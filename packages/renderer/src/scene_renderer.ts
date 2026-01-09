import {
    GraphicsDevice, EN_FORMAT, EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, EN_USAGE, EN_RESOURCE_STATE,
    WGPUBuffer, WGPUTexture, EN_TEX_TYPE, RenderPassImage, EN_LOAD_OP, RenderCommandBuffer
} from 'graphics';
import { mat4, vec4 } from 'gl-matrix';
import { ArcBallController } from './arcball_controller';
import { SkyRenderer } from './sky_renderer';
import { Renderer } from './renderer';
import { MipmapGenerator } from './mipmap_generator';
import { ModelLoader, ModelResources } from './model_loader';
import { ImageRenderer } from './image_renderer';
import { MeshRenderer } from './mesh_renderer';
import { Tonemap } from './pass/tonemap';
// import { CopyCommandBuffer } from 'graphics/src/core/copy_command_buffer';

export class SceneRenderer extends Renderer {
    private _viewMatrixBuffer: WGPUBuffer;

    private _projMatrixBuffer: WGPUBuffer;

    private _modelMatrixBuffer: WGPUBuffer;

    private _cameraPosBuffer: WGPUBuffer;

    private _needUpdate = true;

    private _colorTexture: WGPUTexture;

    private _depthStencilTexture: WGPUTexture;

    private _resolvedTexture1: WGPUTexture;
    private _resolvedTexture2: WGPUTexture;

    private _textures: WGPUTexture[] = [];

    private _controller: ArcBallController;

    private _projMatrix = mat4.create();

    private _modelMatrix = mat4.create();

    private _alwaysUpdate = true;

    private _skyRenderer: SkyRenderer;
    private _imageRenderer: ImageRenderer;
    private _meshRenderer: MeshRenderer;
    private _mipmapGenerator: MipmapGenerator;

    private _modelResources: ModelResources;

    private _modelLoader: ModelLoader;

    private _tonemap: Tonemap;

    private _debug = false;

    public constructor(graphicsDevice: GraphicsDevice) {
        super(graphicsDevice);

        this._skyRenderer = new SkyRenderer(graphicsDevice);
        this._imageRenderer = new ImageRenderer(graphicsDevice);
        this._mipmapGenerator = new MipmapGenerator(graphicsDevice);
        this._modelLoader = new ModelLoader(graphicsDevice);

        this._modelLoader.load('models/DamagedHelmet/DamagedHelmet.gltf').then((res: ModelResources) => {
            this._modelResources = res;
            this._modelMatrix = res.matrix || mat4.create(); //todo

            this._needUpdate = true;
        })
        this._meshRenderer = new MeshRenderer(graphicsDevice);
        this._skyRenderer.load('images/birchwood_4k.hdr').then(() => {
            this._needUpdate = true;
        });
        // this._skyRenderer.load('images/HDR_Light_Studio_Free_HDRI_Design_14.hdr');
        this._createTextures();

        this._tonemap = new Tonemap(graphicsDevice);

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

    // todo: ecs
    public update() {
        if (this._controller.needUpdate) {
            const view = this._controller.getMatrix();
            this._viewMatrixBuffer.update(new Float32Array(view));

            this._cameraPosBuffer.update(new Float32Array(this._controller.pos));

            this._skyRenderer.update(this._controller.pos, view, this._projMatrix);

            this._needUpdate = true;
        }

        // todo: dirty mark
        {
            this._modelMatrixBuffer.update(new Float32Array(this._modelMatrix));
            // this._needUpdate = true;
        }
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
            const cmd = this._graphicsDevice.beginCommand();

            this._preprocess(cmd);

            this._renderScene(cmd);

            const res = this._postprocess(cmd);

            this._present(cmd, res);

            this._graphicsDevice.submit();
        }

        this._needUpdate = this._alwaysUpdate;

        requestAnimationFrame(() => this.render());
    }

    public destroy(): void {
        this._modelResources.vertexBuffers.forEach(buffer => buffer.destroy());
        this._modelResources.indexBuffer?.destroy();
        this._modelResources.diffuseTexture?.destroy();
        this._modelResources.occlusionTexture?.destroy();
        this._modelResources.emissiveTexture?.destroy();
        this._modelResources.metallicRoughnessTexture?.destroy();
        this._modelResources.emissiveTexture?.destroy();

        this._controller.destroy();
    }

    private _preprocess(cmd: RenderCommandBuffer) {
        this._skyRenderer.renderEnvMap(cmd, this._mipmapGenerator);
    }

    private _renderScene(cmd: RenderCommandBuffer) {
        this._graphicsDevice.beginEvent(cmd, 'render mesh');
        this._graphicsDevice.beginRenderPass(cmd,
            [RenderPassImage.renderTarget({ resource: this._colorTexture, resolveTarget: this._resolvedTexture1, load_op: EN_LOAD_OP.CLEAR }),
            RenderPassImage.depthStencil({ resource: this._depthStencilTexture, load_op: EN_LOAD_OP.CLEAR })]
        );

        this._meshRenderer.render(cmd, this._modelResources, this._skyRenderer.envrenderingColorTextureFiltered,
            this._viewMatrixBuffer, this._projMatrixBuffer, this._modelMatrixBuffer, this._cameraPosBuffer);

        this._skyRenderer.render(cmd);

        this._graphicsDevice.endRenderPass(cmd);
        this._graphicsDevice.endEvent(cmd);
    }

    private _present(cmd: RenderCommandBuffer, texture: WGPUTexture) {
        this._graphicsDevice.beginEvent(cmd, 'present');
        this._graphicsDevice.beginRenderPassSC(cmd);

        this._imageRenderer.render(cmd, texture);

        this._graphicsDevice.endRenderPass(cmd);
        this._graphicsDevice.endEvent(cmd);
    }

    private _postprocess(cmd: RenderCommandBuffer) {
        this._tonemap.render(cmd, this._resolvedTexture1, this._resolvedTexture2);

        [this._resolvedTexture2, this._resolvedTexture1] = [this._resolvedTexture1, this._resolvedTexture2];

        return this._resolvedTexture1;
    }

    private _createTextures() {
        const { width, height } = this._graphicsDevice.canvas;
        const sampleCount = 4;

        const colorFormat = EN_FORMAT.R16G16B16A16_FLOAT;

        {
            this._colorTexture = this._graphicsDevice.createTexture({
                type: EN_TEX_TYPE.TEXTURE_2D,
                width,
                height,
                depth: 1,
                arraySize: 1,
                mipLevels: 1,
                usage: EN_USAGE.DEFAULT,
                format: colorFormat,
                sampleCount,
                bindFlags: EN_BIND_FLAG.RENDER_TARGET,
                miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
                clear: { color: vec4.fromValues(0.2, 0.2, 0.2, 1) },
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

        {
            const desc = {
                type: EN_TEX_TYPE.TEXTURE_2D,
                width,
                height,
                depth: 1,
                arraySize: 1,
                mipLevels: 1,
                usage: EN_USAGE.DEFAULT,
                format: colorFormat,
                sampleCount: 1,
                bindFlags: EN_BIND_FLAG.RENDER_TARGET | EN_BIND_FLAG.SHADER_RESOURCE | EN_BIND_FLAG.UNORDERED_ACCESS,
                miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
                clear: { color: vec4.fromValues(0.2, 0.2, 0.2, 1) },
                layout: EN_RESOURCE_STATE.RENDERTARGET,
                name: 'color render target resolved'
            };
            this._resolvedTexture1 = this._graphicsDevice.createTexture(desc);
            this._resolvedTexture2 = this._graphicsDevice.createTexture(desc);
        }

        this._textures.push(
            this._colorTexture,
            this._depthStencilTexture,
            this._resolvedTexture1,
            this._resolvedTexture2);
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
