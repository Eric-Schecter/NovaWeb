import {
    GraphicsDevice, GraphicsPipeline, BlendState, DepthStencilState, EN_BLEND, EN_BLEND_OP,
    EN_COLOR_WRITE, EN_COMPARISION_FUNC, EN_CULL_MODE, EN_DEPTH_WRITE_MASK, EN_FILL_MODE,
    EN_PRIMITIVE_TOPOLOGY, EN_STENCIL_OP, RasterizerState, InputLayout, EN_FORMAT,
    EN_INPUT_CLASSIFICATION, EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, EN_USAGE,
    EN_INDEX_BUFFER_FORMAT, convertFormatFromWGPU, EN_RESOURCE_STATE, EN_COMPONENT_SWIZZLE,
    GPUBufferDesc, WGPUBuffer, WGPUTexture, EN_TEX_TYPE, RenderPassImage,
    EN_FILTER,
    EN_TEXTURE_ADDRESS_MODE,
    EN_SAMPLER_BORDER_COLOR,
    SubresourceData
} from 'graphics';
import { Accessor, Texture, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4, vec4 } from 'gl-matrix';
import { EN_LOAD_OP } from 'graphics/src/core/renderpass_image';
import { ArcBallController } from './arcball_controller';
import { Sampler, SamplerDesc, TextureDesc } from 'graphics/src/core/resources';

export class SceneRenderer {
    private _pipeline?: GraphicsPipeline;

    private _vertexBuffers: WGPUBuffer[] = [];

    private _indexBuffer: WGPUBuffer;

    private _viewMatrixBuffer: WGPUBuffer;

    private _projMatrixBuffer: WGPUBuffer;

    private _modelMatrixBuffer: WGPUBuffer;

    private _needUpdate = true;

    private _colorTexture: WGPUTexture;

    private _depthStencilTexture: WGPUTexture;

    private _textures: WGPUTexture[] = [];

    private _controller: ArcBallController;

    private _projMatrix = mat4.create();

    private _modelMatrix = mat4.create();

    private _sampler: Sampler;

    private _diffuseTexture?: WGPUTexture;

    private _normalTexture?: WGPUTexture;
    private _occlusionTexture?: WGPUTexture;
    private _emissiveTexture?: WGPUTexture;
    private _metallicRoughnessTexture?: WGPUTexture;

    public constructor(private _graphicsDevie: GraphicsDevice) {
        this._setupPipeline();
        this._loadModel();
        this._createMSAATextures();

        const { width, height } = _graphicsDevie.canvas;
        mat4.perspective(this._projMatrix, 45, width / height, 0.1, 1000.0);

        this._viewMatrixBuffer = this._setupUniformBuffer(Array.from(mat4.create()), 'view matrix');
        this._projMatrixBuffer = this._setupUniformBuffer(Array.from(this._projMatrix), 'proj matrix');
        this._modelMatrixBuffer = this._setupUniformBuffer(Array.from(this._modelMatrix), 'model matrix');

        this._controller = new ArcBallController(_graphicsDevie.canvas);

        {
            const desc: SamplerDesc = {
                filter: EN_FILTER.MIN_MAG_MIP_LINEAR,
                addressU: EN_TEXTURE_ADDRESS_MODE.WRAP,
                addressV: EN_TEXTURE_ADDRESS_MODE.WRAP,
                addressW: EN_TEXTURE_ADDRESS_MODE.WRAP,
                mipLodBias: 0,
                maxAnisotropy: 0,
                comparisonFunc: EN_COMPARISION_FUNC.NEVER,
                borderColor: EN_SAMPLER_BORDER_COLOR.OPAQUE_BLACK,
                minLod: 0,
                maxLod: 0,
            };

            this._sampler = this._graphicsDevie.createSampler(desc);
        }

        const observer = new ResizeObserver(entries => {
            const { limits: { maxTextureDimension2D } } = this._graphicsDevie;
            for (const entry of entries) {
                const canvas = entry.target as HTMLCanvasElement;
                const width = entry.contentBoxSize[0].inlineSize;
                const height = entry.contentBoxSize[0].blockSize;
                canvas.width = Math.max(1, Math.min(width, maxTextureDimension2D));
                canvas.height = Math.max(1, Math.min(height, maxTextureDimension2D));
            }
            const canvas = entries[0].target as HTMLCanvasElement;
            const { width, height } = canvas;
            this._textures.forEach(texture => {
                texture.resize(width, height);
            })
            mat4.perspective(this._projMatrix, 45, width / height, 0.1, 1000.0);
            this._projMatrixBuffer.update(new Float32Array(Array.from(this._projMatrix)));

            this._needUpdate = true;
        });
        observer.observe(this._graphicsDevie.canvas);
    }

    public render(): void {
        if (this._controller.needUpdate) {
            const view = this._controller.getMatrix();
            this._viewMatrixBuffer.update(new Float32Array(view));
        }
        this._modelMatrixBuffer.update(new Float32Array(this._modelMatrix));

        if (this._needUpdate) {
            if (this._pipeline && this._vertexBuffers.length && this._indexBuffer && this._diffuseTexture && this._emissiveTexture && this._normalTexture) {

                const cmd = this._graphicsDevie.beginCommand('cmd');
                this._graphicsDevie.beginEvent(cmd, 'render mesh');
                this._graphicsDevie.beginRenderPassSC(cmd,
                    RenderPassImage.renderTarget(this._colorTexture, EN_LOAD_OP.CLEAR),
                    RenderPassImage.depthStencil(this._depthStencilTexture, EN_LOAD_OP.CLEAR)
                );
                this._graphicsDevie.bindPipeline(cmd, this._pipeline);
                this._graphicsDevie.bindVertexBuffers(cmd, this._vertexBuffers, 0);
                this._graphicsDevie.bindIndexBuffer(cmd, this._indexBuffer, EN_INDEX_BUFFER_FORMAT.UINT32, 0);
                this._graphicsDevie.bindResource(cmd, this._viewMatrixBuffer, 0);
                this._graphicsDevie.bindResource(cmd, this._projMatrixBuffer, 1);
                this._graphicsDevie.bindResource(cmd, this._modelMatrixBuffer, 2);
                this._graphicsDevie.bindSampler(cmd, this._sampler, 3);
                this._graphicsDevie.bindResource(cmd, this._diffuseTexture, 4);
                this._graphicsDevie.bindResource(cmd, this._emissiveTexture, 5);
                // this._graphicsDevie.bindResource(cmd, this._normalTexture, 6);
                // this._graphicsDevie.bindResource(cmd, this._diffuseTexture, 4);
                // this._graphicsDevie.bindResource(cmd, this._diffuseTexture, 4);
                this._graphicsDevie.drawIndexed(cmd, this._indexBuffer.getDesc().count);
                this._graphicsDevie.endRenderPass(cmd);
                this._graphicsDevie.endEvent(cmd);

                this._graphicsDevie.submit();
            }
        }
        requestAnimationFrame(() => this.render());
    }

    public destroy(): void {
        this._vertexBuffers.forEach(buffer => buffer.destroy());
        this._indexBuffer.destroy();
        this._controller.destroy();
    }

    private _setupUniformBuffer(data: number[], name: string) {
        const color = new Float32Array(data);
        const desc: GPUBufferDesc = {
            size: color.byteLength,
            name,
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.CONSTANT_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: color.byteLength / Float32Array.BYTES_PER_ELEMENT,
        }
        return this._graphicsDevie.createBuffer(desc, color);
    }

    private async _setupPipeline() {
        // const [vsFullScreen, psFullScreen] = await Promise.all([this._graphicsDevie.createShader('shaders/fullscreen_vs.wgsl'), this._graphicsDevie.createShader('shaders/color_ps.wgsl')]);
        const [vs, ps] = await Promise.all([this._graphicsDevie.createShader('shaders/mesh_vs.wgsl'), this._graphicsDevie.createShader('shaders/mesh_ps.wgsl')]);

        const il: InputLayout = {
            elements: [
                {
                    semanticIndex: 0,
                    format: EN_FORMAT.R32G32B32_FLOAT,
                    alignedByteOffset: 0,
                    inputSlotClass: EN_INPUT_CLASSIFICATION.PER_VERTEX_DATA
                },
                {
                    semanticIndex: 1,
                    format: EN_FORMAT.R32G32B32_FLOAT,
                    alignedByteOffset: 0,
                    inputSlotClass: EN_INPUT_CLASSIFICATION.PER_VERTEX_DATA
                },
                {
                    semanticIndex: 2,
                    format: EN_FORMAT.R32G32_FLOAT,
                    alignedByteOffset: 0,
                    inputSlotClass: EN_INPUT_CLASSIFICATION.PER_VERTEX_DATA
                },
                // {
                //     "COLOR",
                //     0,
                //     Rendering:: Format:: R8G8B8A8_UNORM,
                //         0,
                //         Rendering:: InputLayout:: APPEND_ALIGNED_ELEMENT,
                //             Rendering:: InputClassification:: PER_VERTEX_DATA
                // },
            ]
        };

        const dss: DepthStencilState = {
            depthEnable: true,
            stencilEnable: false,
            depthBoundsTestEnable: false,
            depthWriteMask: EN_DEPTH_WRITE_MASK.ALL,
            depthFunc: EN_COMPARISION_FUNC.LESS,
            stencilReadMask: 0,
            stencilWriteMask: 0xff,
            frontFace: {
                stencilFunc: EN_COMPARISION_FUNC.ALWAYS,
                stencilPassOp: EN_STENCIL_OP.REPLACE,
                stencilFailOp: EN_STENCIL_OP.KEEP,
                stencilDepthFailOp: EN_STENCIL_OP.KEEP,
            },
            backFace: {
                stencilFunc: EN_COMPARISION_FUNC.ALWAYS,
                stencilPassOp: EN_STENCIL_OP.REPLACE,
                stencilFailOp: EN_STENCIL_OP.KEEP,
                stencilDepthFailOp: EN_STENCIL_OP.KEEP,
            }
        };

        const rs: RasterizerState = {
            fillMode: EN_FILL_MODE.SOLID,
            cullMode: EN_CULL_MODE.NONE,
            depthBias: 0,
            depthBiasClamp: 0,
            slopeScaledDepthBias: 0,
            depthClipEnable: false, // not supported
            multisampleEnable: true,
            antialiasedLineEnable: false,
            conservativeRasterizationEnable: false,
            forcedSampleCount: 0,
            lineWidth: 1,
            frontCounterClockwise: true,
        };

        const bs: BlendState = {
            renderTarget: [
                {
                    srcBlend: EN_BLEND.SRC_ALPHA,
                    destBlend: EN_BLEND.INV_SRC_ALPHA,
                    blendOp: EN_BLEND_OP.ADD,
                    srcBlendAlpha: EN_BLEND.ONE,
                    destBlendAlpha: EN_BLEND.INV_SRC_ALPHA,
                    blendOpAlpha: EN_BLEND_OP.ADD,
                    blendEnable: true,
                    renderTargetWriteMask: EN_COLOR_WRITE.ENABLE_ALL
                }
            ],
            alphaToCoverageEnable: false,
            independentBlendEnable: false,
        };

        this._pipeline = this._graphicsDevie.createPipeline({
            vs,
            ps,
            topology: EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST,

            il,
            bs,
            rs,
            dss,
            patchControlPoints: 1,

            sampleMask: 0xFFFFFFFF,
            name: 'color',
        })

        // this._pipelineFullScreen = this._graphicsDevie.createPipeline({
        //     vs: vsFullScreen,
        //     ps: psFullScreen,
        //     topology: EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST,

        //     bs,
        //     rs,
        //     dss,
        //     patchControlPoints: 1,

        //     sampleMask: 0xFFFFFFFF,
        //     name: 'full screen',
        // })
    }

    // private _convertRGBtoRGBA(rgbData: Uint8Array, width: number, height: number): Uint8Array {
    //     const rgbSize = width * height * 3;
    //     if (rgbData.length !== rgbSize) {
    //         throw new Error(`RGB数据大小不匹配: ${rgbData.length} !== ${rgbSize}`);
    //     }

    //     const rgbaData = new Uint8Array(width * height * 4);

    //     for (let i = 0; i < width * height; i++) {
    //         const srcIdx = i * 3;
    //         const dstIdx = i * 4;

    //         rgbaData[dstIdx] = rgbData[srcIdx];      // R
    //         rgbaData[dstIdx + 1] = rgbData[srcIdx + 1];  // G
    //         rgbaData[dstIdx + 2] = rgbData[srcIdx + 2];  // B
    //         rgbaData[dstIdx + 3] = 255;                  // A
    //     }

    //     return rgbaData;
    // }

    private async _createTexture(texture: Texture | null) {
        if (!texture) {
            return;
        }
        const size = texture.getSize();
        if (!size) {
            throw new Error('get image size failed');
        }
        const desc: TextureDesc = {
            type: EN_TEX_TYPE.TEXTURE_2D,
            width: size[0],
            height: size[1],
            depth: 1,
            arraySize: 1,
            mipLevels: 1,
            format: EN_FORMAT.R8G8B8A8_UNORM,
            sampleCount: 1,
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.SHADER_RESOURCE | EN_BIND_FLAG.RENDER_TARGET, // todo:remove render target
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            clear: {},
            layout: EN_RESOURCE_STATE.SHADER_RESOURCE,
            swizzle: { r: EN_COMPONENT_SWIZZLE.ONE, g: EN_COMPONENT_SWIZZLE.ONE, b: EN_COMPONENT_SWIZZLE.ONE, a: EN_COMPONENT_SWIZZLE.ONE },
            name: texture.getName(),
        };

        const imageData = texture.getImage() as Uint8Array<ArrayBuffer>;
        const blob = new Blob([imageData], { type: texture.getMimeType() || 'image/png' });
        const imageBitmap = await createImageBitmap(blob);

        const data: SubresourceData = {
            dataPtr: imageBitmap,
            rowRitch: size[0],
            slicePitch: 0
        };
        return this._graphicsDevie.createTexture(desc, [data]);
    }

    private async _loadModel() {
        const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
        const document = await io.read('models/DamagedHelmet/DamagedHelmet.gltf');
        const rootNode = document.getRoot();
        this._modelMatrix = rootNode.listNodes()[0].getMatrix();

        let used = false; // todo: one material for now
        rootNode.listMaterials().forEach(async (material) => {
            if (used) { return }
            used = true;
            this._diffuseTexture = await this._createTexture(material.getBaseColorTexture());
            this._normalTexture = await this._createTexture(material.getNormalTexture());
            this._occlusionTexture = await this._createTexture(material.getOcclusionTexture());
            this._emissiveTexture = await this._createTexture(material.getEmissiveTexture());
            this._metallicRoughnessTexture = await this._createTexture(material.getMetallicRoughnessTexture());
        })

        rootNode.listMeshes().forEach(mesh => {
            mesh.listPrimitives().forEach(primitive => {
                const position = primitive.getAttribute('POSITION');
                if (!position) {
                    console.warn('No POSITION attribute found in primitive', primitive);
                    return;
                }
                const indices = primitive.getIndices();
                if (!indices) {
                    console.warn('No INDICES attribute found in primitive', primitive);
                    return;
                }
                this._vertexBuffers.push(this.createVertexBuffer(position));

                const normal = primitive.getAttribute('NORMAL');
                if (normal) {
                    this._vertexBuffers.push(this.createVertexBuffer(normal));
                }
                const uv0 = primitive.getAttribute('TEXCOORD_0');
                if (uv0) {
                    this._vertexBuffers.push(this.createVertexBuffer(uv0));
                }
                this._indexBuffer = this.createIndexBuffer(indices);
            });
        });
    }

    private _createMSAATextures() {
        const width = this._graphicsDevie.canvas.width;
        const height = this._graphicsDevie.canvas.height;
        const sampleCount = 4;

        {
            this._colorTexture = this._graphicsDevie.createTexture({
                type: EN_TEX_TYPE.TEXTURE_2D,
                width,
                height,
                depth: 1,
                arraySize: 1,
                mipLevels: 1,
                usage: EN_USAGE.DEFAULT,
                format: convertFormatFromWGPU(navigator.gpu.getPreferredCanvasFormat()),
                sampleCount,
                bindFlags: EN_BIND_FLAG.RENDER_TARGET,
                miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
                clear: { color: vec4.fromValues(0.2, 0.2, 0.2, 0.2) },
                layout: EN_RESOURCE_STATE.RENDERTARGET,
                swizzle: { r: EN_COMPONENT_SWIZZLE.ONE, g: EN_COMPONENT_SWIZZLE.ONE, b: EN_COMPONENT_SWIZZLE.ONE, a: EN_COMPONENT_SWIZZLE.ONE },
                name: 'color render target'
            });
        }

        {
            this._depthStencilTexture = this._graphicsDevie.createTexture({
                type: EN_TEX_TYPE.TEXTURE_2D,
                width,
                height,
                depth: 1,
                arraySize: 1,
                mipLevels: 1,
                usage: EN_USAGE.DEFAULT,
                format: EN_FORMAT.D24_UNORM_S8_UINT,
                sampleCount,
                bindFlags: EN_BIND_FLAG.RENDER_TARGET,
                miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
                clear: { depth: 1, stencil: 0 },
                layout: EN_RESOURCE_STATE.RENDERTARGET,
                swizzle: { r: EN_COMPONENT_SWIZZLE.ONE, g: EN_COMPONENT_SWIZZLE.ONE, b: EN_COMPONENT_SWIZZLE.ONE, a: EN_COMPONENT_SWIZZLE.ONE },
                name: 'depth stencil render target'
            });
        }

        this._textures.push(this._colorTexture, this._depthStencilTexture);
    }

    private createVertexBuffer(data: Accessor): WGPUBuffer {
        const dataArray = data.getArray();
        if (!dataArray) {
            throw new Error('data accessor does not have an array');
        }

        const vertexData = new Float32Array(dataArray);

        const desc: GPUBufferDesc = {
            size: vertexData.byteLength,
            name: 'mesh vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.VERTEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: vertexData.byteLength / Float32Array.BYTES_PER_ELEMENT,
        }

        return this._graphicsDevie.createBuffer(desc, vertexData);
    }

    private createIndexBuffer(indices: Accessor): WGPUBuffer {
        const indexArray = indices.getArray();
        if (!indexArray) {
            throw new Error('Index accessor does not have an array');
        }

        const indexData = new Uint32Array(indexArray);

        const desc: GPUBufferDesc = {
            size: indexData.byteLength,
            name: 'mesh vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.INDEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: indexData.byteLength / Uint32Array.BYTES_PER_ELEMENT,
        }

        return this._graphicsDevie.createBuffer(desc, indexData);
    }
}
