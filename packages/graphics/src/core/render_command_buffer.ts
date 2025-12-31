import { ComputePipeline } from './compute_pipeline';
import { Pipeline } from './pipeline';
import { RenderPassInfo } from './renderpass_info';
import { ResourceBinding } from './resouce_binding';

export class RenderCommandBuffer {
    public commandEncoder: GPUCommandEncoder;

    public renderPassEncoder: GPURenderPassEncoder;

    public computePassEncoder: GPUComputePassEncoder;

    public graphicsPipeline?: Pipeline;

    public computePipeline?: ComputePipeline;

    public renderPassInfo?: RenderPassInfo;

    public binder = new ResourceBinding();
}
