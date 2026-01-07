import {
    GraphicsDevice, GraphicsPipeline, BlendState, DepthStencilState, EN_BLEND, EN_BLEND_OP,
    EN_COLOR_WRITE, EN_COMPARISION_FUNC, EN_CULL_MODE, EN_DEPTH_WRITE_MASK, EN_FILL_MODE,
    EN_PRIMITIVE_TOPOLOGY, EN_STENCIL_OP, RasterizerState, InputLayout, EN_FORMAT,
    EN_INPUT_CLASSIFICATION, EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, EN_USAGE,
    EN_INDEX_BUFFER_FORMAT, convertFormatFromWGPU, EN_RESOURCE_STATE,
    GPUBufferDesc, WGPUBuffer, WGPUTexture, EN_TEX_TYPE, RenderPassImage,
    SubresourceData, EN_LOAD_OP, TextureDesc, getFormatStride,
    // alignTo,
    RenderCommandBuffer
} from 'graphics';
import { Accessor, Texture, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4, vec2, vec3, vec4 } from 'gl-matrix';
import { ArcBallController } from './arcball_controller';
import { SkyRenderer } from './sky_renderer';
import { Renderer } from './renderer';
import { MipmapGenerator } from './mipmap_generator';
// import { CopyCommandBuffer } from 'graphics/src/core/copy_command_buffer';

export class SceneRenderer extends Renderer {
    private _pipeline?: GraphicsPipeline;

    private _vertexBuffers: WGPUBuffer[] = [];

    private _indexBuffer: WGPUBuffer;

    private _viewMatrixBuffer: WGPUBuffer;

    private _projMatrixBuffer: WGPUBuffer;

    private _modelMatrixBuffer: WGPUBuffer;

    private _cameraPosBuffer: WGPUBuffer;

    private _needUpdate = true;

    private _colorTexture: WGPUTexture;

    private _depthStencilTexture: WGPUTexture;

    private _textures: WGPUTexture[] = [];

    private _controller: ArcBallController;

    private _projMatrix = mat4.create();

    private _modelMatrix = mat4.create();

    private _diffuseTexture?: WGPUTexture;

    private _normalTexture?: WGPUTexture;
    private _occlusionTexture?: WGPUTexture;
    private _emissiveTexture?: WGPUTexture;
    private _metallicRoughnessTexture?: WGPUTexture;

    private _alwaysUpdate = true;

    private _skyRenderer: SkyRenderer;

    private _mipmapGenerator: MipmapGenerator;

    private _debug = false;

    private _mark = false;

    public constructor(graphicsDevice: GraphicsDevice) {
        super(graphicsDevice);

        this._skyRenderer = new SkyRenderer(graphicsDevice);
        this._mipmapGenerator = new MipmapGenerator(graphicsDevice);

        this._setupPipeline();
        this._loadModel('models/DamagedHelmet/DamagedHelmet.gltf');
        this._skyRenderer.load('images/birchwood_4k.hdr');
        // this._skyRenderer.load('images/HDR_Light_Studio_Free_HDRI_Design_14.hdr');
        this._createMSAATextures();

        const { width, height } = this._graphicsDevice.canvas;
        mat4.perspectiveZO(this._projMatrix, 45, width / height, 0.1, 1000.0);

        this._controller = new ArcBallController(this._graphicsDevice.canvas);

        this._viewMatrixBuffer = this._setupUniformBuffer(Array.from(mat4.create()), 'view matrix');
        this._projMatrixBuffer = this._setupUniformBuffer(Array.from(this._projMatrix), 'proj matrix');
        this._modelMatrixBuffer = this._setupUniformBuffer(Array.from(this._modelMatrix), 'model matrix');
        this._cameraPosBuffer = this._setupUniformBuffer(Array.from(this._controller.pos), 'camera pos');

        const observer = new ResizeObserver(entries => {
            const { limits: { maxTextureDimension2D } } = this._graphicsDevice;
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
        observer.observe(this._graphicsDevice.canvas);
    }

    public update() {
        if (this._controller.needUpdate) {
            const view = this._controller.getMatrix();
            this._viewMatrixBuffer.update(new Float32Array(view));

            this._cameraPosBuffer.update(new Float32Array(this._controller.pos));

            this._skyRenderer.update(this._controller.pos, view, this._projMatrix);

            this._needUpdate = true;
        }
        this._modelMatrixBuffer.update(new Float32Array(this._modelMatrix));
    }

    public render(): void {
        this.update();

        // if (this._debug) {
        //     if (this._needUpdate && this._skyRenderer.envrenderingColorTextureFiltered) {
        //         this._displayMipmaps(this._skyRenderer.envrenderingColorTextureFiltered).then(res => {
        //             document.body.appendChild(res);
        //         });
        //     }
        // }

        if (this._needUpdate) {
            if (this._pipeline && this._vertexBuffers.length
                && this._indexBuffer && this._diffuseTexture
                && this._emissiveTexture && this._normalTexture
                && this._metallicRoughnessTexture && this._occlusionTexture) {
                const cmd = this._graphicsDevice.beginCommand();

                this._skyRenderer.renderEnvMap(cmd, this._mipmapGenerator);

                this._renderMesh(cmd, this._pipeline, this._diffuseTexture, this._emissiveTexture,
                    this._normalTexture, this._metallicRoughnessTexture, this._occlusionTexture);

                this._postprocess(cmd);
            }

            this._graphicsDevice.submit();
        }

        this._needUpdate = this._alwaysUpdate;

        requestAnimationFrame(() =>
            this.render()
        );
    }

    public destroy(): void {
        this._vertexBuffers.forEach(buffer => buffer.destroy());
        this._indexBuffer.destroy();
        this._controller.destroy();
    }

    private _renderMesh(cmd: RenderCommandBuffer, pipeline: GraphicsPipeline, diffuseTexture: WGPUTexture,
        emissiveTexture: WGPUTexture, normalTexture: WGPUTexture, metallicRoughnessTexture: WGPUTexture, occlusionTexture: WGPUTexture
    ) {
        this._graphicsDevice.beginEvent(cmd, 'render mesh');
        this._graphicsDevice.beginRenderPassSC(cmd,
            RenderPassImage.renderTarget({ resource: this._colorTexture, load_op: EN_LOAD_OP.CLEAR }),
            RenderPassImage.depthStencil({ resource: this._depthStencilTexture, load_op: EN_LOAD_OP.CLEAR })
        );

        this._graphicsDevice.bindPipeline(cmd, pipeline);
        this._graphicsDevice.bindVertexBuffers(cmd, this._vertexBuffers, 0);
        this._graphicsDevice.bindIndexBuffer(cmd, this._indexBuffer, EN_INDEX_BUFFER_FORMAT.UINT32, 0);
        this._graphicsDevice.bindResource(cmd, this._viewMatrixBuffer, 0);
        this._graphicsDevice.bindResource(cmd, this._projMatrixBuffer, 1);
        this._graphicsDevice.bindResource(cmd, this._modelMatrixBuffer, 2);
        this._graphicsDevice.bindSampler(cmd, this._sampler, 3);
        this._graphicsDevice.bindResource(cmd, diffuseTexture, 4);
        this._graphicsDevice.bindResource(cmd, emissiveTexture, 5);
        this._graphicsDevice.bindResource(cmd, normalTexture, 6);
        this._graphicsDevice.bindResource(cmd, metallicRoughnessTexture, 7);
        this._graphicsDevice.bindResource(cmd, occlusionTexture, 8);
        this._graphicsDevice.bindResource(cmd, this._skyRenderer.envrenderingColorTextureFiltered, 9);
        this._graphicsDevice.bindResource(cmd, this._cameraPosBuffer, 10);
        this._graphicsDevice.drawIndexed(cmd, this._indexBuffer.desc.count);

        this._skyRenderer.render(cmd);

        this._graphicsDevice.endRenderPass(cmd);
        this._graphicsDevice.endEvent(cmd);
    }

    private _postprocess(cmd: RenderCommandBuffer) {

    }

    private async _setupPipeline() {
        {
            const [vs, ps] = await Promise.all([this._graphicsDevice.createShader('shaders/mesh_vs.wgsl'), this._graphicsDevice.createShader('shaders/mesh_ps.wgsl')]);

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
                    {
                        semanticIndex: 3,
                        format: EN_FORMAT.R32G32B32A32_FLOAT,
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
                cullMode: EN_CULL_MODE.BACK,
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

            this._pipeline = this._graphicsDevice.createPipeline({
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

            this._needUpdate = true;
        }
    }

    private async _createTexture(texture: Texture | null) {
        if (!texture) {
            return;
        }
        const size = texture.getSize();
        if (!size) {
            throw new Error('get image size failed');
        }
        const [width, height] = size;
        const desc: TextureDesc = {
            type: EN_TEX_TYPE.TEXTURE_2D,
            width,
            height,
            depth: 1,
            arraySize: 1,
            mipLevels: 1,
            format: EN_FORMAT.R8G8B8A8_UNORM,
            sampleCount: 1,
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.SHADER_RESOURCE,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            clear: {},
            layout: EN_RESOURCE_STATE.SHADER_RESOURCE,
            name: texture.getName(),
        };

        const imageData = texture.getImage() as Uint8Array;
        const buffer = imageData.slice();
        const blob = new Blob([buffer], { type: 'application/octet-stream' });
        const imageBitmap = await createImageBitmap(blob);

        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
        if (!ctx) {
            throw new Error('Failed to get 2D context');
        }
        ctx.drawImage(imageBitmap, 0, 0);
        const pixelData = ctx.getImageData(0, 0, width, height).data;

        const stride = getFormatStride(desc.format);
        const data: SubresourceData = {
            dataPtr: pixelData,
            rowRitch: width * stride,
            slicePitch: width * height * stride
        };

        const res = this._graphicsDevice.createTexture(desc, [data]);
        imageBitmap.close();

        this._needUpdate = true;

        return res;
    }

    private _accessorToVec3Array(accessor: any): vec3[] {
        const arr = accessor.getArray(); // Float32Array
        const count = accessor.getCount();
        const output: vec3[] = new Array(count);

        for (let i = 0; i < count; i++) {
            const offset = i * 3; // vec3
            output[i] = vec3.fromValues(arr[offset], arr[offset + 1], arr[offset + 2]);
        }

        return output;
    }

    private _accessorToVec2Array(accessor: any): vec2[] {
        const arr = accessor.getArray(); // Float32Array
        const count = accessor.getCount();
        const output: vec2[] = new Array(count);

        for (let i = 0; i < count; i++) {
            const offset = i * 2; // vec2
            output[i] = vec2.fromValues(arr[offset], arr[offset + 1]);
        }

        return output;
    }

    private _accessorToIndexArray(accessor: any): number[] {
        const arr = accessor.getArray(); // Uint16Array / Uint32Array
        return Array.from(arr);
    }

    private _vec4ArrayToFloat32Array(tangents: vec4[]): Float32Array<ArrayBuffer> {
        const arr = new Float32Array(tangents.length * 4);
        for (let i = 0; i < tangents.length; i++) {
            arr[i * 4 + 0] = tangents[i][0];
            arr[i * 4 + 1] = tangents[i][1];
            arr[i * 4 + 2] = tangents[i][2];
            arr[i * 4 + 3] = tangents[i][3];
        }
        return arr;
    }

    private async _loadModel(url: string) {
        const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
        const document = await io.read(url);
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

            const baseColor = material.getBaseColorFactor();
            const metallic = material.getMetallicFactor();
            const roughness = material.getRoughnessFactor();
            console.log(baseColor, roughness, metallic);

            const specGlossExtension = material.getExtension('KHR_materials_pbrSpecularGlossiness');
            if (specGlossExtension) {
                console.log('  This material uses the Specular/Glossiness workflow.');
                // const diffuseFactor = specGlossExtension.getDiffuseFactor();
                // const specularFactor = specGlossExtension.getSpecularFactor();
                // console.log('  Diffuse Factor:', diffuseFactor);
                // console.log('  Specular Factor:', specularFactor);
            }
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

                this._vertexBuffers.push(this.createVertexBuffer(new Float32Array(position.getArray()!)));

                const normal = primitive.getAttribute('NORMAL');
                if (normal) {
                    this._vertexBuffers.push(this.createVertexBuffer(new Float32Array(normal.getArray()!)));
                }
                const uv0 = primitive.getAttribute('TEXCOORD_0');
                if (uv0) {
                    this._vertexBuffers.push(this.createVertexBuffer(new Float32Array(uv0.getArray()!)));
                }
                const tangent = primitive.getAttribute('TANGENT');
                if (tangent) {
                    this._vertexBuffers.push(this.createVertexBuffer(new Float32Array(tangent.getArray()!)));
                } else {
                    const tangentData = this._generateTangentData(
                        this._accessorToVec3Array(position),
                        this._accessorToVec3Array(normal),
                        this._accessorToVec2Array(uv0),
                        this._accessorToIndexArray(indices));

                    this._vertexBuffers.push(this.createVertexBuffer(this._vec4ArrayToFloat32Array(tangentData)));
                }
                this._indexBuffer = this.createIndexBuffer(indices);
            });
        });
    }

    private _createMSAATextures() {
        const width = this._graphicsDevice.canvas.width;
        const height = this._graphicsDevice.canvas.height;
        const sampleCount = 4;

        {
            this._colorTexture = this._graphicsDevice.createTexture({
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
                name: 'color render target'
            });
        }

        {
            this._depthStencilTexture = this._graphicsDevice.createTexture({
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
                name: 'depth stencil render target'
            });
        }

        this._textures.push(this._colorTexture, this._depthStencilTexture);
    }

    private _generateTangentData(
        positions: vec3[],
        normals: vec3[],
        uvs: vec2[],
        indices: number[]
    ): vec4[] {
        const tangents: vec4[] = new Array(positions.length)
            .fill(0)
            .map(() => vec4.create());

        for (let i = 0; i < indices.length; i += 3) {
            const i0 = indices[i + 0];
            const i1 = indices[i + 1];
            const i2 = indices[i + 2];

            const v0 = positions[i0];
            const v1 = positions[i1];
            const v2 = positions[i2];

            let uv0 = vec2.clone(uvs[i0]);
            let uv1 = vec2.clone(uvs[i1]);
            let uv2 = vec2.clone(uvs[i2]);

            uv0[1] *= -1;
            uv1[1] *= -1;
            uv2[1] *= -1;

            const n0 = normals[i0];
            const n1 = normals[i1];
            const n2 = normals[i2];

            const facenormal = vec3.create();
            vec3.add(facenormal, n0, n1);
            vec3.add(facenormal, facenormal, n2);
            vec3.normalize(facenormal, facenormal);

            const e1 = vec3.create();
            const e2 = vec3.create();
            vec3.subtract(e1, v1, v0);
            vec3.subtract(e2, v2, v0);

            const s1 = uv1[0] - uv0[0];
            const s2 = uv2[0] - uv0[0];
            const t1 = uv1[1] - uv0[1];
            const t2 = uv2[1] - uv0[1];

            const denom = s1 * t2 - s2 * t1;
            if (Math.abs(denom) < 1e-8) {
                console.warn('Denom is zero when generating tangents');
                continue;
            }

            const r = 1.0 / denom;

            const sdir = vec3.create();
            const tdir = vec3.create();

            const tmp1 = vec3.create();
            const tmp2 = vec3.create();
            vec3.scale(tmp1, e1, t2);
            vec3.scale(tmp2, e2, t1);
            vec3.subtract(sdir, tmp1, tmp2);
            vec3.scale(sdir, sdir, r);

            vec3.scale(tmp1, e2, s1);
            vec3.scale(tmp2, e1, s2);
            vec3.subtract(tdir, tmp1, tmp2);
            vec3.scale(tdir, tdir, r);

            const tangent = vec3.create();
            const dot = vec3.dot(facenormal, sdir);
            vec3.scale(tmp1, facenormal, dot);
            vec3.subtract(tangent, sdir, tmp1);
            vec3.normalize(tangent, tangent);

            const cross = vec3.create();
            vec3.cross(cross, tangent, facenormal);
            const sign = vec3.dot(cross, tdir) < 0 ? -1 : 1;

            const t = vec4.fromValues(tangent[0], tangent[1], tangent[2], sign);

            for (const idx of [i0, i1, i2]) {
                vec4.add(tangents[idx], tangents[idx], t);
            }
        }

        for (let i = 0; i < tangents.length; i++) {
            const t = tangents[i];
            const tangentVec = vec3.fromValues(t[0], t[1], t[2]);
            vec3.normalize(tangentVec, tangentVec);
            tangents[i] = vec4.fromValues(tangentVec[0], tangentVec[1], tangentVec[2], t[3]);
        }

        return tangents;
    }


    private createVertexBuffer(vertexData: Float32Array<ArrayBuffer>): WGPUBuffer {
        const desc: GPUBufferDesc = {
            size: vertexData.byteLength,
            name: 'mesh vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.VERTEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: vertexData.byteLength / Float32Array.BYTES_PER_ELEMENT,
        }

        return this._graphicsDevice.createBuffer(desc, vertexData);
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

        return this._graphicsDevice.createBuffer(desc, indexData);
    }

    // private async _getDataFromBuffer(buffer: WGPUBuffer, width: number, height: number, bytesPerRow: number) {
    //     await buffer.resource.mapAsync(GPUMapMode.READ);
    //     const mappedData = buffer.resource.getMappedRange();
    //     // const data = new Uint8ClampedArray(buffer.mappedData);

    //     const data = new Float32Array(mappedData);

    //     const imageData = new ImageData(width, height);
    //     console.log(width, height,111);
    //     for (let y = 0; y < height; y++) {
    //         for (let x = 0; x < width; x++) {
    //             const srcIdx = y * bytesPerRow + x * 4;
    //             const dstIdx = (y * width + x) * 4;

    //             imageData.data[dstIdx] = data[srcIdx + 2] * 255;     // R
    //             imageData.data[dstIdx + 1] = data[srcIdx + 1]* 255; // G
    //             imageData.data[dstIdx + 2] = data[srcIdx]* 255;     // B
    //             imageData.data[dstIdx + 3] = data[srcIdx + 3]* 255; // A
    //         }
    //     }

    //     console.log(data,11133);

    //     buffer.resource.unmap();

    //     return imageData;
    // }

    // private async _displayMipmaps(texture: WGPUTexture) {
    //     const maxWidth = 512;
    //     const padding = 4;
    //     const backgroundColor = '#1a1a1a';
    //     const showInfo = true;

    //     const canvas = document.createElement('canvas');
    //     canvas.style.position = 'fixed';
    //     canvas.style.top = '0px';
    //     canvas.style.left = '0px';
    //     const ctx = canvas.getContext('2d')!;

    //     const mipLevels = texture.resource.mipLevelCount || 1;
    //     let totalWidth = 0, maxHeight = 0;
    //     const mipSizes = [];

    //     for (let level = 0; level < mipLevels; level++) {
    //         const width = Math.max(1, texture.resource.width >> level);
    //         const height = Math.max(1, texture.resource.height >> level);

    //         const scale = Math.min(1, maxWidth / width);
    //         const displayWidth = width * scale;
    //         const displayHeight = height * scale;

    //         mipSizes.push({ width, height, displayWidth, displayHeight });
    //         totalWidth += displayWidth + padding;
    //         maxHeight = Math.max(maxHeight, displayHeight);
    //     }

    //     canvas.width = totalWidth;
    //     canvas.height = maxHeight + (showInfo ? 30 : 0);

    //     ctx.fillStyle = backgroundColor;
    //     ctx.fillRect(0, 0, canvas.width, canvas.height);

    //     const alignedBytes = 256;
    //     let x = 0;
    //     for (let level = 0; level < mipLevels; level++) {
    //         const { width, height, displayWidth, displayHeight } = mipSizes[level];

    //         const bytesPerRow = alignTo(width * alignedBytes, alignedBytes);
    //         const bufferSize = bytesPerRow * height;

    //         const cmdBuffer = new CopyCommandBuffer(this._graphicsDevice, EN_USAGE.READBACK, bufferSize);

    //         const cmd = cmdBuffer.begin();

    //         this._graphicsDevice.copyTextureToBuffer(cmd, cmdBuffer.stagingBuffer, 0, texture, level);

    //         cmdBuffer.end();

    //         const imageData = await this._getDataFromBuffer(cmdBuffer.stagingBuffer, width, height, bytesPerRow);

    //         {
    //             ctx.putImageData(imageData, 0, 0, 0, 0, width, height);

    //             ctx.drawImage(
    //                 ctx.canvas,
    //                 0, 0, width, height,
    //                 x, 0, displayWidth, displayHeight
    //             );

    //             ctx.strokeStyle = '#666';
    //             ctx.strokeRect(x, 0, displayWidth, displayHeight);

    //             if (showInfo) {
    //                 ctx.fillStyle = 'white';
    //                 ctx.font = '12px monospace';
    //                 ctx.fillText(
    //                     `L${level}: ${width}×${height}`,
    //                     x + 5,
    //                     displayHeight + 20
    //                 );
    //             }

    //             x += displayWidth + padding;
    //         }
    //     }

    //     return canvas;
    // }
}
