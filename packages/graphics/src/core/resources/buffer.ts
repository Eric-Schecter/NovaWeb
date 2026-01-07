import { EN_USAGE, EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, hasFlag } from '../graphics';
import { GPUResource, EN_TYPE } from './resource';

export type GPUBufferDesc = {
    count: number;

    size: number;

    usage: EN_USAGE;

    bindFlags: EN_BIND_FLAG;

    miscFlags: EN_RESOURCE_MISC_FLAG;

    stride: number; // only needed for structured buffer types!

    // format: EN_FORMAT; // only needed for typed buffer!

    // alignment: number; // needed for tile pools

    name: string; // debug name
};

function getUsage(bindFlag: EN_BIND_FLAG, miscFlag: EN_RESOURCE_MISC_FLAG, bufferUsage: EN_USAGE): number {
    let usage = 0;

    if (bindFlag & EN_BIND_FLAG.VERTEX_BUFFER) {
        usage |= GPUBufferUsage.VERTEX;
    }
    if (bindFlag & EN_BIND_FLAG.INDEX_BUFFER) {
        usage |= GPUBufferUsage.INDEX;
    }
    if (bindFlag & EN_BIND_FLAG.CONSTANT_BUFFER) {
        usage |= GPUBufferUsage.UNIFORM;
    }
    if (bindFlag & EN_BIND_FLAG.SHADER_RESOURCE) {
        usage |= GPUBufferUsage.STORAGE;
        usage |= GPUBufferUsage.COPY_SRC;
    }
    if (bindFlag & EN_BIND_FLAG.UNORDERED_ACCESS) {
        usage |= GPUBufferUsage.STORAGE;
        usage |= GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_DST;
    }

    if (miscFlag & EN_RESOURCE_MISC_FLAG.BUFFER_RAW) {
        usage |= GPUBufferUsage.STORAGE;
    }
    if (miscFlag & EN_RESOURCE_MISC_FLAG.BUFFER_STRUCTURED) {
        usage |= GPUBufferUsage.STORAGE;
    }
    if (miscFlag & EN_RESOURCE_MISC_FLAG.INDIRECT_ARGS) {
        usage |= GPUBufferUsage.INDIRECT;
    }

    if (hasFlag(bufferUsage, EN_USAGE.READBACK)) {
        usage |= GPUBufferUsage.MAP_READ;
        usage |= GPUBufferUsage.COPY_DST;
    }
    else if (hasFlag(bufferUsage, EN_USAGE.UPLOAD)) {
        usage |= GPUBufferUsage.MAP_WRITE;
        usage |= GPUBufferUsage.COPY_SRC;
    } else {
        usage |= GPUBufferUsage.COPY_SRC;
        usage |= GPUBufferUsage.COPY_DST;
    }

    return usage;
}

export class WGPUBuffer extends GPUResource {
    private _resource: GPUBuffer;

    public constructor(private _desc: GPUBufferDesc, private _device: GPUDevice) {
        super();
        this.type = EN_TYPE.BUFFER;

        const { name, size, usage, bindFlags, miscFlags } = this._desc;

        const bufferDesc: GPUBufferDescriptor = {
            label: name,
            size,
            usage: getUsage(bindFlags, miscFlags, usage),
        };

        // if (usage === EN_USAGE.READBACK || usage === EN_USAGE.UPLOAD) {
        //     bufferDesc.mappedAtCreation = true;
        // }

        this._resource = this._device.createBuffer(bufferDesc);

        // if (usage === EN_USAGE.READBACK || usage === EN_USAGE.UPLOAD) {
        //     this._mappedData = this._resource.getMappedRange();
        // }
    }

    public update(data: GPUAllowSharedBufferSource) {
        this._device.queue.writeBuffer(
            this._resource,
            0,
            data
        );
    }

    public get mappedData() {
        return this._mappedData;
    }

    public get desc(): GPUBufferDesc {
        return this._desc;
    }

    public get resource(): GPUBuffer {
        return this._resource;
    }

    public destroy(): void {
        this._resource.destroy();
    }
}
