import { EN_RESOURCE_MISC_FLAG, EN_SUBRESOURCE_TYPE } from "./graphics";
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

    private _defaultGroupIndex = 0;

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
            const subresource = this.table.SRV_index[i];
            if (resource) {
                if (resource.type === EN_TYPE.BUFFER) {
                    const buffer = (resource as WGPUBuffer);
                    entries.push({
                        binding: i, resource: {
                            buffer: buffer.resource,
                            offset: 0,
                            size: buffer.desc.size,
                        }
                    });
                } else if (resource.type === EN_TYPE.TEXTURE) {
                    const texture = (resource as WGPUTexture);
                    // const view: GPUTextureView = subresource < 0 ? texture.srv! : texture.subresourcesSRV[subresource];
                    entries.push({ binding: i, resource: this._createTextureView(texture, EN_SUBRESOURCE_TYPE.SRV, 0, texture.desc.arraySize, subresource, texture.desc.mipLevels) });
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
        for (let i = 0; i < this.table.UAV.length; i++) {
            const resource = this.table.UAV[i];
            const subresource = this.table.UAV_index[i];
            if (resource) {
                if (resource.type === EN_TYPE.BUFFER) {
                    const buffer = (resource as WGPUBuffer);
                    entries.push({
                        binding: i, resource: {
                            buffer: buffer.resource,
                            offset: 0,
                            size: buffer.desc.size,
                        }
                    });
                } else if (resource.type === EN_TYPE.TEXTURE) {
                    const texture = (resource as WGPUTexture);
                    // const view: GPUTextureView = subresource < 0 ? texture.uav! : texture.subresourcesUAV[subresource];
                    entries.push({ binding: i, resource: this._createTextureView(texture, EN_SUBRESOURCE_TYPE.UAV, 0, texture.desc.arraySize, subresource, texture.desc.mipLevels) });
                } else {
                    throw new Error('not supported type');
                }
            }
        }

        if (cmd.graphicsPipeline) {
            const bindGroup = device.createBindGroup({
                layout: cmd.graphicsPipeline.resource?.getBindGroupLayout(this._defaultGroupIndex) as GPUBindGroupLayout,
                entries,
            });
            cmd.renderPassEncoder.setBindGroup(this._defaultGroupIndex, bindGroup);
        }
        else if (cmd.computePipeline) {
            const bindGroup = device.createBindGroup({
                layout: cmd.computePipeline.resource?.getBindGroupLayout(this._defaultGroupIndex) as GPUBindGroupLayout,
                entries,
            });
            cmd.computePassEncoder.setBindGroup(this._defaultGroupIndex, bindGroup);
        }

        // this.dirty = false;
        this.init();
    }

    private _createTextureView(
        texture: WGPUTexture,
        type: EN_SUBRESOURCE_TYPE,
        firstSlice = 0,
        sliceCount = -1,
        firstMip = 0,
        mipCount = -1
    ): GPUTextureView {
        const desc = texture.desc;

        const baseMipLevel = firstMip < 0 ? 0 : firstMip;
        let mip = Math.max(1, mipCount - baseMipLevel);
        // if (mipCount < 0) {
        //     mip = 1;
        // }
        if (firstMip >= 0) {
            mip = 1;
        }

        const descriptor: GPUTextureViewDescriptor = {
            baseArrayLayer: firstSlice,
            arrayLayerCount: sliceCount < 0 ? desc.arraySize : sliceCount,
            baseMipLevel,
            mipLevelCount: mip, // todo
            dimension: '2d', // todo
        };

        if (desc.miscFlags == EN_RESOURCE_MISC_FLAG.TEXTURECUBE) {
            if (type === EN_SUBRESOURCE_TYPE.UAV) {
                descriptor.dimension = '2d-array';
            }
            else {
                descriptor.dimension = 'cube';
            }
        }

        return texture.resource.createView(descriptor);
    }

}
