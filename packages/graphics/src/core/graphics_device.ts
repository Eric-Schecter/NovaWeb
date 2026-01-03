import { vec4 } from 'gl-matrix';
import { ComputePipeline } from './compute_pipeline';
import {
    EN_GRAPHICSDEVICE_CAPABILITY,
    SubresourceData,
    Viewport,
    Rect,
    EN_INDEX_BUFFER_FORMAT,
    EN_BIND_FLAG,
    EN_RESOURCE_MISC_FLAG,
    isFormatDepthSupport,
    isFormatStencilSupport,
    convertFormatFromWGPU,
    convertLoadOp,
    convertStoreOp,
} from './graphics';
import { IGraphicsDevice } from './i_graphics_device';
import { PipelineDesc, GraphicsPipeline } from './graphics_pipeline';
import { RenderCommandBuffer } from './render_command_buffer';
import {
    EN_RENDERTARGET_TYPE,
    RenderPassImage
} from './renderpass_image';
import { RenderPassInfo } from './renderpass_info';
import { WGPUBuffer, EN_TYPE, GPUBufferDesc, TextureDesc, WGPUTexture, Shader, SamplerDesc, Sampler, GPUResource } from './resources';

export class GraphicsDevice implements IGraphicsDevice {
    private _debug = true;

    private _shadersCached = new Map<string, Shader>();

    private _commandBuffers: RenderCommandBuffer[] = [];

    public limits: GPUSupportedLimits;

    private constructor(public _device: GPUDevice, private _context: GPUCanvasContext,
        private _adapter: GPUAdapter, public canvas: HTMLCanvasElement,
    ) {
        this.limits = _device.limits;
        console.log(this._adapter);
    }

    public static async create(canvas: HTMLCanvasElement): Promise<GraphicsDevice> {
        const context = canvas.getContext('webgpu');
        if (!context) {
            throw new Error('WebGPU context not supported');
        }

        const adapter = await navigator.gpu?.requestAdapter();
        if (!adapter) {
            throw new Error('No GPU adapter found');
        }

        const supportsFloat32Filterable = adapter.features.has("float32-filterable");

        if (!supportsFloat32Filterable) {
            console.warn("float32-filterable not support");
        }
        const requiredFeatures: GPUFeatureName[] = supportsFloat32Filterable
            ? ["float32-filterable"]
            : [];

        const device = await adapter.requestDevice({
            requiredFeatures
        });
        if (!device) {
            throw new Error('Failed to get GPU device');
        }

        const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
        context.configure({
            device,
            format: presentationFormat,
            alphaMode: 'premultiplied',
        });

        device.lost.then((info) => {
            console.error(`WebGPU device was lost: ${info.message}`);

            // 'reason' will be 'destroyed' if we intentionally destroy the device.
            // if (info.reason !== 'destroyed') {

            // }
        });

        return new GraphicsDevice(device, context, adapter, canvas);
    }

    public checkCapability(capability: EN_GRAPHICSDEVICE_CAPABILITY): boolean {
        throw new Error('Method not implemented.');
    }

    public createBuffer(desc: GPUBufferDesc, data: GPUAllowSharedBufferSource): WGPUBuffer {
        const buffer = new WGPUBuffer(desc, this._device);

        if (data.byteLength > 0) {
            this._device.queue.writeBuffer(buffer.getResource(), 0, data, desc.stride, desc.count);
        }

        // const { miscFlags, bindFlags } = desc;
        // if (!(miscFlags & EN_RESOURCE_MISC_FLAG.NO_DEFAULT_DESCRIPTORS)) {
        //     if (bindFlags & EN_BIND_FLAG.SHADER_RESOURCE) {
        //         createSubresource(buffer, EN_SUBRESOURCE_TYPE.SRV, 0, desc.size);
        //     }
        //     if (bindFlags & EN_BIND_FLAG.UNORDERED_ACCESS) {
        //         createSubresource(buffer, EN_SUBRESOURCE_TYPE.UAV, 0, desc.size);
        //     }
        // }

        return buffer;
    }

    public createTexture(desc: TextureDesc, data: SubresourceData[] = []): WGPUTexture {
        const texture = new WGPUTexture(desc, this._device);

        if (data.length > 0) {
            // todo: just one resource for now
            const [d] = data;
            this._device.queue.writeTexture(
                { texture: texture.getResource() },
                d.dataPtr,
                { bytesPerRow: d.rowRitch },
                { width: desc.width, height: desc.height, depthOrArrayLayers: texture.depthOrArray }
            );
        }

        // if (!HasFlag(desc.misc_flags, ResourceMiscFlag:: NO_DEFAULT_DESCRIPTORS)) {
        //     if (HasFlag(desc.bind_flags, BindFlag:: RENDER_TARGET)) {
        //         CreateSubresource(texture, SubresourceType:: RTV);
        //     }
        //     if (HasFlag(desc.bind_flags, BindFlag:: DEPTH_STENCIL)) {
        //         CreateSubresource(texture, SubresourceType:: DSV);
        //     }
        //     if (HasFlag(desc.bind_flags, BindFlag:: SHADER_RESOURCE)) {
        //         CreateSubresource(texture, SubresourceType:: SRV);
        //     }
        //     if (HasFlag(desc.bind_flags, BindFlag:: UNORDERED_ACCESS)) {
        //         CreateSubresource(texture, SubresourceType:: UAV);
        //     }
        // }

        return texture;
    }

    public async createShader(filePath: string): Promise<Shader> {
        if (this._shadersCached.has(filePath)) {
            return this._shadersCached.get(filePath) as Shader;
        }
        const shader = await Shader.create(filePath, this._device);
        this._shadersCached.set(filePath, shader);
        return shader;
    }

    public createSampler(desc: SamplerDesc): Sampler {
        const sampler = new Sampler(desc, this._device);

        // todo: cached

        return sampler;
    }

    public createPipeline(desc: PipelineDesc, renderPassInfo?: RenderPassInfo): GraphicsPipeline {
        const pipeline = new GraphicsPipeline(desc, this._device, renderPassInfo);

        // todo: cached

        return pipeline;
    }

    public createComputePipeline(shader: Shader): ComputePipeline {
        const pipeline = new ComputePipeline(shader);

        // todo: cached

        return pipeline;
    }

    public async wait(): Promise<void> {
        await this._device.queue.onSubmittedWorkDone();
    }

    public beginCommand(name = ''): RenderCommandBuffer {
        const commandBuffer = new RenderCommandBuffer();

        // commandBuffer.binder.Init(m_allocation);
        this._commandBuffers.push(commandBuffer);

        commandBuffer.commandEncoder = this._device.createCommandEncoder({
            label: name,
        });

        return commandBuffer;
    }

    public submit(): void {
        if (this._commandBuffers.length == 0) {
            return;
        }

        const commands: GPUCommandBuffer[] = [];

        for (const cmd of this._commandBuffers) {
            const { commandEncoder } = cmd;

            const commandBuffer = commandEncoder.finish();

            commands.push(commandBuffer);
        }

        // submit
        this._device.queue.submit(commands);

        this._commandBuffers = [];
    }

    public beginRenderPassSC(renderCommandBuffer: RenderCommandBuffer, colorImage?: RenderPassImage, depthImage?: RenderPassImage): void {
        const swapchainTexture = this._context.getCurrentTexture();
        const swapchainView = swapchainTexture.createView()

        // todo: configure
        const clearValue = {
            r: 0.2, g: 0.2, b: 0.2, a: 1
        }
        const { width, height } = this._context.canvas;

        const colorAttachments: GPURenderPassColorAttachment[] = [];
        if (colorImage) {
            colorAttachments.push({
                view: colorImage.texture.getResource().createView(),
                resolveTarget: swapchainView,
                loadOp: 'clear',
                storeOp: 'store',
                clearValue,
            })
        } else {
            colorAttachments.push({
                view: swapchainView,
                loadOp: 'clear',
                storeOp: 'store',
                clearValue,
            })
        }

        const renderPassDesc: GPURenderPassDescriptor = {
            label: 'renderPass',
            colorAttachments,
        };

        if (depthImage) {
            const view = depthImage.texture.getResource();
            const { texture, loadop, storeop } = depthImage;
            const { clear, format } = texture.getDesc();
            renderPassDesc.depthStencilAttachment = {
                view,
                depthLoadOp: convertLoadOp(loadop),
                depthStoreOp: convertStoreOp(storeop),
                depthClearValue: clear.depth,
            }

            if (isFormatStencilSupport(format)) {
                renderPassDesc.depthStencilAttachment.stencilLoadOp = convertLoadOp(loadop);
                renderPassDesc.depthStencilAttachment.stencilStoreOp = convertStoreOp(storeop);
                renderPassDesc.depthStencilAttachment.stencilClearValue = clear.stencil;
            }
        }

        const renderPassEncoder = renderCommandBuffer.commandEncoder.beginRenderPass(renderPassDesc);

        renderPassEncoder.setViewport(0, 0, width, height, 0, 1);
        renderPassEncoder.setScissorRect(0, 0, width, height);

        renderCommandBuffer.renderPassEncoder = renderPassEncoder;

        if (depthImage) {
            renderCommandBuffer.renderPassInfo = new RenderPassInfo(convertFormatFromWGPU(navigator.gpu.getPreferredCanvasFormat()), depthImage.texture.getDesc().format);
        } else {
            renderCommandBuffer.renderPassInfo = new RenderPassInfo(convertFormatFromWGPU(navigator.gpu.getPreferredCanvasFormat()));
        }

        if (colorImage) {
            renderCommandBuffer.renderPassInfo.sampleCount = colorImage.texture.getDesc().sampleCount;
        }
    }

    public beginRenderPass(renderCommandBuffer: RenderCommandBuffer, renderpassImages: RenderPassImage[]): void {
        const colorAttachments: GPURenderPassColorAttachment[] = [];
        let depthStencilAttachment: GPURenderPassDepthStencilAttachment | undefined;

        for (const renderpassImage of renderpassImages) {
            const { texture, type, loadop, storeop, subresource } = renderpassImage;
            const { clear, format } = texture.getDesc();

            switch (type) {
                case EN_RENDERTARGET_TYPE.RENDERTARGET: {
                    // todo
                    // const view = subresource < 0 ? texture.RTV.ImageView
                    //     : texture.subresourcesRTV[subresource].ImageView;
                    const view = texture.getResource().createView({
                        baseArrayLayer: subresource,
                        arrayLayerCount: 1,
                    });

                    const color = clear.color || vec4.fromValues(0, 0, 0, 1);

                    const colorAttachment: GPURenderPassColorAttachment = {
                        view,
                        loadOp: convertLoadOp(loadop),
                        storeOp: convertStoreOp(storeop),
                        clearValue: {
                            r: color[0],
                            g: color[1],
                            b: color[2],
                            a: color[3],
                        }
                    };

                    colorAttachments.push(colorAttachment);
                    break;
                }
                case EN_RENDERTARGET_TYPE.DEPTH_STENCIL: {
                    // const view = subresource < 0 ? texture.DSV.ImageView
                    //     : texture.subresourcesDSV[subresource].ImageView;
                    const view = texture.getResource().createView({
                        baseArrayLayer: subresource,
                        arrayLayerCount: 1,
                    });
                    depthStencilAttachment = {
                        view,
                        depthLoadOp: convertLoadOp(loadop),
                        depthStoreOp: convertStoreOp(storeop),
                        depthClearValue: clear.depth,
                    }

                    if (isFormatStencilSupport(format)) {
                        depthStencilAttachment.stencilLoadOp = convertLoadOp(loadop);
                        depthStencilAttachment.stencilStoreOp = convertStoreOp(storeop);
                        depthStencilAttachment.stencilClearValue = clear.stencil;
                    }

                    break;
                }
                default: {
                    console.error('not supported');
                    break;
                }
            }
        }

        const renderPassDesc: GPURenderPassDescriptor = {
            colorAttachments,
        }
        renderPassDesc.depthStencilAttachment = depthStencilAttachment;

        const renderPassEncoder = renderCommandBuffer.commandEncoder.beginRenderPass(renderPassDesc);

        // renderPassEncoder.setViewport(0, 0, width, height, 0, 1);
        // renderPassEncoder.setScissorRect(0, 0, width, height);

        renderCommandBuffer.renderPassEncoder = renderPassEncoder;

        renderCommandBuffer.renderPassInfo = new RenderPassInfo(renderpassImages);
        renderCommandBuffer.renderPassInfo.sampleCount = renderpassImages[0].texture.getDesc().sampleCount;
    }

    public endRenderPass(cmd: RenderCommandBuffer): void {
        cmd.renderPassEncoder.end();

        cmd.renderPassInfo = undefined;
    }

    public bindViewport(cmd: RenderCommandBuffer, viewport: Viewport): void {
        const { topLeftX, topLeftY, width, height, minDepth, maxDepth } = viewport;
        cmd.renderPassEncoder.setViewport(topLeftX, topLeftY, width, height, minDepth, maxDepth);
    }

    public bindScissorRects(cmd: RenderCommandBuffer, rect: Rect): void {
        const { left, right, top, bottom } = rect;
        const x = Math.max(0, left);
        const y = Math.max(0, top);
        const width = Math.abs(right - left);
        const height = Math.abs(top - bottom);
        cmd.renderPassEncoder.setScissorRect(x, y, width, height);
    }

    public bindResource(cmd: RenderCommandBuffer, resource: GPUResource, slot: number, subresource = -1): void {
        const binder = cmd.binder;
        if (binder.table.SRV[slot] != resource || binder.table.SRV_index[slot] != subresource) {
            binder.table.SRV[slot] = resource;
            binder.table.SRV_index[slot] = subresource;
            binder.dirty = true;
        }
    }

    public bindUAV(cmd: RenderCommandBuffer, resource: GPUResource, slot: number, subresource = -1): void {
        const binder = cmd.binder;
        if (binder.table.UAV[slot] != resource || binder.table.UAV_index[slot] != subresource) {
            binder.table.UAV[slot] = resource;
            binder.table.UAV_index[slot] = subresource;
            binder.dirty = true;
        }
    }

    public bindSampler(cmd: RenderCommandBuffer, sampler: Sampler, slot: number): void {
        const binder = cmd.binder;
        if (binder.table.SAM[slot] != sampler) {
            binder.table.SAM[slot] = sampler;
            binder.dirty = true;
        }
    }

    public bindConstantBuffer(cmd: RenderCommandBuffer, buffer: WGPUBuffer, slot: number, offset: number): void {
        const binder = cmd.binder;

        if (binder.table.CBV[slot] != buffer) {
            binder.table.CBV[slot] = buffer;
            binder.dirty = true;
        }

        if (binder.table.CBV_offset[slot] != offset) {
            binder.table.CBV_offset[slot] = offset;
            binder.dirty = true;
        }
    }

    public bindVertexBuffers(
        cmd: RenderCommandBuffer,
        vertexBuffers: WGPUBuffer[],
        slot: number,
        offsets: number[] = [],
    ): void {
        for (let i = 0; i < vertexBuffers.length; i++) {
            cmd.renderPassEncoder.setVertexBuffer(slot + i, vertexBuffers[i].getResource(), offsets[i]);
        }
    }

    public bindIndexBuffer(cmd: RenderCommandBuffer, indexBuffer: WGPUBuffer, format: EN_INDEX_BUFFER_FORMAT, offset: number): void {
        cmd.renderPassEncoder.setIndexBuffer(
            indexBuffer.getResource(),
            format == EN_INDEX_BUFFER_FORMAT.UINT16 ? 'uint16' : 'uint32',
            offset);
    }

    public bindStencilRef(cmd: RenderCommandBuffer, value: number): void {
        cmd.renderPassEncoder.setStencilReference(value);
    }

    public bindPipeline(cmd: RenderCommandBuffer, pipeline: GraphicsPipeline): void {
        if (cmd.graphicsPipeline == pipeline) {
            return;
        }

        cmd.computePipeline = undefined;

        // cmd.binder.dirty = true;

        const pl = pipeline.getResource();
        if (pl) {
            cmd.renderPassEncoder.setPipeline(pl);

            // webgpuCommandBuffer->PrePipeline = WebGPUPipeline;
        }

        cmd.graphicsPipeline = pipeline;
    }

    public bindComputePipeline(cmd: RenderCommandBuffer, pipeline: ComputePipeline): void {
        throw new Error('Method not implemented.');
    }

    // public createSubresource(buffer: GPUBuffer, type: EN_SUBRESOURCE_TYPE, offset: number, size: number, format: EN_FORMAT): void {

    // }

    // public createSubresource(
    //     texture: Texture,
    //     type: EN_SUBRESOURCE_TYPE,
    //     firstSlice: number,
    //     sliceCount: number,
    //     firstMip: number,
    //     mipCount: number,
    //     format: EN_FORMAT,
    //     aspect: EN_IMAGE_ASPECT,
    //     swizzle: Swizzle,
    // ): void {

    // }

    public pushConstants(cmd: RenderCommandBuffer, data: any, size: number, offset: number): void {
        throw new Error('Method not implemented.');
    }

    public draw(cmd: RenderCommandBuffer, vertexCount: number, startVertexLocation = 0): void {
        this._preDraw(cmd);

        cmd.renderPassEncoder.draw(vertexCount, 1, startVertexLocation, 0);
    }

    public drawIndexed(cmd: RenderCommandBuffer, indexCount: number, startIndexLocation = 0, baseVertexLocation = 0): void {
        this._preDraw(cmd);

        cmd.renderPassEncoder.drawIndexed(indexCount, 1, startIndexLocation, baseVertexLocation, 0);
    }

    public drawInstanced(
        cmd: RenderCommandBuffer,
        vertexCount: number,
        instanceCount: number,
        startVertexLocation = 0,
        startInstanceLocation = 0,
    ): void {
        this._preDraw(cmd);

        cmd.renderPassEncoder.draw(vertexCount, instanceCount, startVertexLocation, startInstanceLocation);
    }

    public drawIndexedInstanced(
        cmd: RenderCommandBuffer,
        indexCount: number,
        instanceCount: number,
        startIndexLocation = 0,
        baseVertexLocation = 0,
        startInstanceLocation = 0,
    ): void {
        this._preDraw(cmd);

        cmd.renderPassEncoder.drawIndexed(indexCount, instanceCount, startIndexLocation, baseVertexLocation, startInstanceLocation);
    }

    public dispatch(cmd: RenderCommandBuffer, threadGroupCountX: number, threadGroupCountY: number, threadGroupCountZ: number): void {
        this._preDispatch(cmd);

        cmd.computePassEncoder.dispatchWorkgroups(threadGroupCountX, threadGroupCountY, threadGroupCountZ);
    }

    public dispatchIndirect(cmd: RenderCommandBuffer, args: WGPUBuffer, args_offset: number): void {
        this._preDispatch(cmd);

        cmd.computePassEncoder.dispatchWorkgroupsIndirect(args.getResource(), args_offset);
    }

    public copyResource(cmd: RenderCommandBuffer, src: WGPUTexture, dst: WGPUTexture): void {
        const src_desc = src.getDesc();
        const dst_desc = dst.getDesc();

        const source: GPUTexelCopyTextureInfo = {
            texture: src.getResource(),
            origin: { x: 0, y: 0, z: 0 },
            mipLevel: 0,
        };

        if (isFormatDepthSupport(src_desc.format)) {
            if (isFormatStencilSupport(src_desc.format)) {
                source.aspect = 'all';
            } else {
                source.aspect = 'depth-only';
            }
        } else {
            source.aspect = 'all';
        }

        const destination: GPUTexelCopyTextureInfo = {
            texture: dst.getResource(),
            origin: { x: 0, y: 0, z: 0 },
            mipLevel: 0,
        };

        if (dst_desc.bindFlags & EN_BIND_FLAG.DEPTH_STENCIL) {
            if (isFormatStencilSupport(dst_desc.format)) {
                destination.aspect = 'all';
            } else {
                destination.aspect = 'depth-only';
            }
        } else {
            destination.aspect = 'all';
        }

        const copySize: GPUExtent3D = { width: dst_desc.width, height: dst_desc.height, depthOrArrayLayers: Math.max(1, dst_desc.depth) };

        cmd.commandEncoder.copyTextureToTexture(source, destination, copySize);
    }

    public copyBuffer(cmd: RenderCommandBuffer, dst: WGPUBuffer, dstOffset: number, src: WGPUBuffer, srcOffset: number, size: number): void {
        cmd.commandEncoder.copyBufferToBuffer(src.getResource(), srcOffset, dst.getResource(), dstOffset, size);
    }

    public clearUAV(cmd: RenderCommandBuffer, resource: WGPUTexture | WGPUBuffer, value: number): void {
        if (resource.type === EN_TYPE.BUFFER) {
            const buffer = resource as WGPUBuffer;
            const bufferSize = buffer.getDesc().size;

            const desc: GPUBufferDescriptor = {
                size: bufferSize,
                usage: GPUBufferUsage.COPY_SRC,
                mappedAtCreation: true,
            };

            const zeroBuffer = this._device.createBuffer(desc);
            new Uint8Array(zeroBuffer.getMappedRange()).fill(0);
            zeroBuffer.unmap();

            cmd.commandEncoder.copyBufferToBuffer(zeroBuffer, 0, buffer.getResource(), 0, bufferSize);
        } else if (resource.type === EN_TYPE.TEXTURE) {
            const texture = resource as WGPUTexture;

            const view = texture.getResource().createView();

            const colorAttachment: GPURenderPassColorAttachment = {
                view,
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: { r: value, g: value, b: value, a: value },
            };

            const desc: GPURenderPassDescriptor = {
                colorAttachments: [colorAttachment],
            };

            cmd.commandEncoder.beginRenderPass(desc);
            cmd.renderPassEncoder.end();
        } else {
            console.error('not supported');
        }
    }

    public beginEvent(cmd: RenderCommandBuffer, name: string): void {
        if (!this._debug) {
            return;
        }
        cmd.commandEncoder.pushDebugGroup(name);
    }

    public endEvent(cmd: RenderCommandBuffer): void {
        if (!this._debug) {
            return;
        }
        cmd.commandEncoder.popDebugGroup();
    }

    public setMarker(cmd: RenderCommandBuffer, name: string): void {
        if (!this._debug) {
            return;
        }
        cmd.renderPassEncoder.insertDebugMarker(name);
    }

    public getMinOffsetAlignment(desc: GPUBufferDesc): number {
        let alignment = 1;
        const { bindFlags, miscFlags } = desc;
        if (bindFlags & EN_BIND_FLAG.CONSTANT_BUFFER) {
            alignment = Math.max(alignment, this._device.limits.minUniformBufferOffsetAlignment);
        }
        if (miscFlags & EN_RESOURCE_MISC_FLAG.BUFFER_RAW || miscFlags & EN_RESOURCE_MISC_FLAG.BUFFER_STRUCTURED) {
            alignment = Math.max(alignment, this._device.limits.minStorageBufferOffsetAlignment);
        }
        return alignment;
    }

    public getFrameCount(): number {
        throw new Error('Method not implemented.');
    }

    private _preDraw(cmd: RenderCommandBuffer): void {
        const { graphicsPipeline } = cmd;
        if (!graphicsPipeline?.getResource() && cmd.renderPassInfo) {
            graphicsPipeline?.createPipeline(cmd.renderPassInfo, this._device);
        }
        // if (graphicsPipeline != cmd.PrePipeline) {
        const pipeline = graphicsPipeline?.getResource();
        if (pipeline) {
            cmd.renderPassEncoder.setPipeline(pipeline);
        } else {
            // console.error('no pipeline');
            throw new Error('no pipeline');
        }

        // webgpuCommandBuffer -> PrePipeline = webgpuCommandBuffer -> GraphicsPipeline;
        // }

        cmd.binder.flush(cmd, this._device);
    }

    private _preDispatch(cmd: RenderCommandBuffer): void { }
}
