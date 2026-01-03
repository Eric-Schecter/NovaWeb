import { EN_RESOURCE_MISC_FLAG } from "./graphics";
import { RenderCommandBuffer } from "./render_command_buffer";
import { EN_TYPE, GPUResource, Sampler, WGPUTexture, WGPUBuffer } from "./resources";

class DescriptorBindingTable {
    CBV: WGPUBuffer[] = []; // uniform buffer
    CBV_offset: number[] = [];
    SRV: GPUResource[] = []; // read only
    SRV_index: number[] = [];
    UAV: GPUResource[] = []; // read/write
    UAV_index: number[] = [];
    SAM: Sampler[] = [];
};

export class ResourceBinding {
    public dirty = false;

    public table = new DescriptorBindingTable();

    public init() {
        this.table.CBV = [];
        this.table.CBV_offset = [];
        this.table.SRV = [];
        this.table.SRV_index = [];
        this.table.UAV = [];
        this.table.UAV_index = [];
        this.table.SAM = [];

        this.dirty = false;
    }

    public flush(cmd: RenderCommandBuffer, device: GPUDevice): void {
        if (!this.dirty) {
            return;
        }
        const entries: GPUBindGroupEntry[] = [];
        for (let i = 0; i < this.table.SRV.length; i++) {
            const resource = this.table.SRV[i];
            if (resource) {
                if (resource.type === EN_TYPE.BUFFER) {
                    const buffer = (resource as WGPUBuffer);
                    entries.push({
                        binding: i, resource: {
                            buffer: buffer.getResource(),
                            offset: 0,
                            size: buffer.getDesc().size,
                        }
                    });
                } else if (resource.type === EN_TYPE.TEXTURE) {
                    const texture = (resource as WGPUTexture);
                    const descriptor: GPUTextureViewDescriptor = {};
                    if(texture.getDesc().miscFlags==EN_RESOURCE_MISC_FLAG.TEXTURECUBE){
                        descriptor.arrayLayerCount = 6;
                        descriptor.dimension = 'cube';
                        //todo: add other case
                    }
                    entries.push({ binding: i, resource: texture.getResource().createView(descriptor) });
                } else {
                    throw new Error('not supported type');
                }
            }
        }
        for (let i = 0; i < this.table.SAM.length; i++) {
            const resource = this.table.SAM[i];
            if (resource) {
                entries.push({
                    binding: i, resource: resource.getResource()
                });
            }
        }

        if (cmd.graphicsPipeline) {
            const bindGroup = device.createBindGroup({
                layout: cmd.graphicsPipeline.getResource()?.getBindGroupLayout(0) as GPUBindGroupLayout,
                entries,
            });
            cmd.renderPassEncoder.setBindGroup(0, bindGroup);
        }
        // if (cmd.computePipeline) {
        //     const bindGroup = device.createBindGroup({
        //         layout: cmd.computePipeline.getResource()?.getBindGroupLayout(0) as GPUBindGroupLayout,
        //         entries,
        //     });
        //     cmd.computePassEncoder.setBindGroup(0, bindGroup);
        // }

        // this.dirty = false;
        this.init();
    }
}
