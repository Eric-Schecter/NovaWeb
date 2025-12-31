import {
    // EN_FORMAT,
    EN_GRAPHICSDEVICE_CAPABILITY,
    // EN_IMAGE_ASPECT,
    EN_INDEX_BUFFER_FORMAT,
    // EN_SUBRESOURCE_TYPE,
    Rect,
    SubresourceData,
    // Swizzle,
    Viewport,
} from './graphics';

import { GraphicsPipeline, PipelineDesc } from './graphics_pipeline';
import { RenderPassInfo } from './renderpass_info';
import { WGPUBuffer, Shader, WGPUTexture, Sampler, SamplerDesc, TextureDesc, GPUBufferDesc } from './resources';
import { ComputePipeline } from './compute_pipeline';
import { RenderCommandBuffer } from './render_command_buffer';
import { RenderPassImage } from './renderpass_image';

export interface IGraphicsDevice {
    checkCapability(capability: EN_GRAPHICSDEVICE_CAPABILITY): boolean;

    createBuffer(desc: GPUBufferDesc, data: GPUAllowSharedBufferSource): WGPUBuffer;

    createTexture(desc: TextureDesc, data: SubresourceData[]): WGPUTexture;

    createShader(filePath: string): Promise<Shader>;

    createSampler(desc: SamplerDesc): Sampler;

    createPipeline(desc: PipelineDesc, renderPassInfo?: RenderPassInfo): GraphicsPipeline;

    createComputePipeline(shader: Shader): ComputePipeline;

    wait(): Promise<void>;

    beginCommand(name: string): RenderCommandBuffer;

    submit(): void;

    beginRenderPass(renderCommandBuffer: RenderCommandBuffer, renderpassImages: RenderPassImage[]): void;

    endRenderPass(cmd: RenderCommandBuffer): void;

    bindViewport(cmd: RenderCommandBuffer, viewport: Viewport): void;

    bindScissorRects(cmd: RenderCommandBuffer, rect: Rect): void;

    bindResource(cmd: RenderCommandBuffer, resource: WGPUTexture | WGPUBuffer, slot: number, subresource: number): void;

    bindUAV(cmd: RenderCommandBuffer, resource: WGPUTexture | WGPUBuffer, slot: number, subresource: number): void;

    bindSampler(cmd: RenderCommandBuffer, sampler: Sampler, slot: number): void;

    bindConstantBuffer(cmd: RenderCommandBuffer, buffer: WGPUBuffer, slot: number, offset: number): void;

    bindVertexBuffers(cmd: RenderCommandBuffer, vertexBuffers: WGPUBuffer[], slot: number, offsets: number[]): void;

    bindIndexBuffer(cmd: RenderCommandBuffer, indexBuffer: WGPUBuffer, format: EN_INDEX_BUFFER_FORMAT, offset: number): void;

    bindStencilRef(cmd: RenderCommandBuffer, value: number): void;

    //   BindBlendFactor(float r, float g, float b, float a, std::shared_ptr<RenderCommandBuffer>
    //  cmd) ;
    bindPipeline(cmd: RenderCommandBuffer, pipeline: GraphicsPipeline): void;

    bindComputePipeline(cmd: RenderCommandBuffer, pipeline: ComputePipeline): void;

    //   BindComputeShader(const Shader* cs, std::shared_ptr<RenderCommandBuffer> cmd) ;
    //  BindDepthBounds(float min_bounds, float max_bounds, std::shared_ptr<RenderCommandBuffer> cmd) ;
    // createSubresource(buffer: WGPUBuffer, type: EN_SUBRESOURCE_TYPE, offset: number, size: number, format: EN_FORMAT): void;

    // createSubresource(
    //     texture: Texture,
    //     type: EN_SUBRESOURCE_TYPE,
    //     firstSlice: number,
    //     sliceCount: number,
    //     firstMip: number,
    //     mipCount: number,
    //     format: EN_FORMAT,
    //     aspect: EN_IMAGE_ASPECT,
    //     swizzle: Swizzle,
    // ): number;

    pushConstants(cmd: RenderCommandBuffer, data: any, size: number, offset: number): void;

    draw(cmd: RenderCommandBuffer, vertexCount: number, startVertexLocation: number): void;

    drawIndexed(cmd: RenderCommandBuffer, indexCount: number, startIndexLocation: number, baseVertexLocation: number): void;

    drawInstanced(
        cmd: RenderCommandBuffer,
        vertexCount: number,
        instanceCount: number,
        startVertexLocation: number,
        startInstanceLocation: number,
    ): void;

    drawIndexedInstanced(
        cmd: RenderCommandBuffer,
        indexCount: number,
        instanceCount: number,
        startIndexLocation: number,
        baseVertexLocation: number,
        startInstanceLocation: number,
    ): void;

    dispatch(cmd: RenderCommandBuffer, threadGroupCountX: number, threadGroupCountY: number, threadGroupCountZ: number): void;

    dispatchIndirect(cmd: RenderCommandBuffer, args: WGPUBuffer, args_offset: number): void;

    // todo: support buffer and texture data transfer?
    copyResource(cmd: RenderCommandBuffer, src: WGPUTexture, dst: WGPUTexture): void;

    copyBuffer(cmd: RenderCommandBuffer, dst: WGPUBuffer, dstOffset: number, src: WGPUBuffer, srcOffset: number, size: number): void;

    clearUAV(cmd: RenderCommandBuffer, resource: WGPUTexture | WGPUBuffer, value: number, subresource: number): void;

    beginEvent(cmd: RenderCommandBuffer, name: string): void;

    endEvent(cmd: RenderCommandBuffer): void;

    setMarker(cmd: RenderCommandBuffer, name: string): void;

    //         // Allocates temporary memory that the CPU can write and GPU can read.
    //         //	It is only alive for one frame and automatically invalidated after that.
    //         GPUAllocation AllocateGPU(const std:: shared_ptr<RenderCommandBuffer>& cmd, const uint64_t dataSize)
    //     {
    //         GPUAllocation allocation;
    // if (dataSize == 0) {
    //     return allocation;
    // }

    // auto & [buffer, offset, alignment] = cmd -> GetFrameAllocator();

    // const auto bufferSize = (buffer ? buffer -> GetDesc().size : 0);

    // if (const uint64_t free_space = bufferSize - offset; dataSize > free_space)
    // {
    //                 GPUBufferDesc desc;
    //     desc.usage = Usage:: UPLOAD;
    //     desc.bind_flags = BindFlag:: CONSTANT_BUFFER | BindFlag:: VERTEX_BUFFER | BindFlag:: INDEX_BUFFER
    //         | BindFlag:: SHADER_RESOURCE;
    //     desc.misc_flags = ResourceMiscFlag:: BUFFER_RAW;
    //     alignment = GetMinOffsetAlignment(desc);
    //     desc.size = AlignTo((bufferSize + dataSize) * 2, alignment);
    //     desc.name = "frame_allocator";
    //     buffer = CreateBuffer(desc);
    //     offset;
    // };

    // allocation.buffer = buffer;
    // allocation.offset = offset;
    // allocation.data = reinterpret_cast <  *> (reinterpret_cast<size_t>(buffer -> mapped_data) + offset);

    // offset += AlignTo(dataSize, alignment);

    // assert(allocation.IsValid());
    // return allocation;
    //         }

    //   UpdateBuffer(
    //     std:: shared_ptr <RenderCommandBuffer > cmd,
    //         std:: shared_ptr < GPUBuffer > buffer,
    //       const * data,
    // uint64_t                             size = ~0,
    //     uint64_t                             offset = 0);

    // template <typename T>
    //  BindDynamicConstantBuffer(
    //   const std::shared_ptr<RenderCommandBuffer> cmd, const T& data, const uint32_t slot)
    // {
    //     const GPUAllocation allocation = AllocateGPU(cmd, sizeof(T));
    //     memcpy(allocation.data, &data, sizeof(T));
    //     BindConstantBuffer(cmd, allocation.buffer, slot, allocation.offset);
    // }

    getMinOffsetAlignment(desc: GPUBufferDesc): number;

    getFrameCount(): number;
}
