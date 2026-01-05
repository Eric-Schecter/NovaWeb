import { ComputePipeline } from './compute_pipeline';
import { GraphicsPipeline } from './graphics_pipeline';
import { RenderPassInfo } from './renderpass_info';
import { ResourceBinding } from './resouce_binding';

export class RenderCommandBuffer {
    public commandEncoder: GPUCommandEncoder;

    public renderPassEncoder: GPURenderPassEncoder;

    public computePassEncoder: GPUComputePassEncoder;

    public graphicsPipeline?: GraphicsPipeline;

    public computePipeline?: ComputePipeline;

    public renderPassInfo?: RenderPassInfo;

    public binder = new ResourceBinding();

    public needUpdate = false;
}
