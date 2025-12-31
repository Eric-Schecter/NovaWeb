import {
    ClearValue,
    convertFormatToWGPU,
    EN_BIND_FLAG,
    EN_FORMAT,
    EN_RESOURCE_MISC_FLAG,
    EN_RESOURCE_STATE,
    EN_USAGE,
    // getFormatStride,
    SubresourceData,
    Swizzle,
} from '../graphics';
import { EN_TYPE, GPUResource } from './resource';

export enum EN_TEX_TYPE {
    TEXTURE_1D,
    TEXTURE_2D,
    TEXTURE_3D,
}

export type TextureDesc = {
    type: EN_TEX_TYPE;

    width: number;

    height: number;

    depth: number;

    arraySize: number;

    mipLevels: number;

    format: EN_FORMAT;

    sampleCount: number;

    usage: EN_USAGE;

    bindFlags: EN_BIND_FLAG;

    miscFlags: EN_RESOURCE_MISC_FLAG;

    clear: ClearValue;

    layout: EN_RESOURCE_STATE;

    swizzle: Swizzle;

    name: string; // debug name
};

function getImageUsage(bindFlags: EN_BIND_FLAG): GPUTextureUsageFlags {
    let usage: GPUTextureUsageFlags = 0;

    if (bindFlags & EN_BIND_FLAG.SHADER_RESOURCE) {
        usage |= GPUTextureUsage.TEXTURE_BINDING;
    }
    if (bindFlags & EN_BIND_FLAG.UNORDERED_ACCESS) {
        usage |= GPUTextureUsage.STORAGE_BINDING;
    }
    if (bindFlags & EN_BIND_FLAG.RENDER_TARGET) {
        usage |= GPUTextureUsage.RENDER_ATTACHMENT;
    }
    if (bindFlags & EN_BIND_FLAG.DEPTH_STENCIL) {
        usage |= GPUTextureUsage.RENDER_ATTACHMENT;
    }

    usage |= GPUTextureUsage.COPY_SRC;
    usage |= GPUTextureUsage.COPY_DST;

    return usage;
}

export class WGPUTexture extends GPUResource {
    private _resource: GPUTexture;

    private _texDesc: GPUTextureDescriptor;

    public constructor(private _desc: TextureDesc, data: SubresourceData[], private _device: GPUDevice) {
        super();
        this.type = EN_TYPE.TEXTURE;

        const { name, width, height, depth, arraySize, format, bindFlags, mipLevels, sampleCount, type, usage } = this._desc;

        this._texDesc = {
            label: name,
            size: { width, height, depthOrArrayLayers: depth * arraySize },
            format: convertFormatToWGPU(format),
            usage: getImageUsage(bindFlags),
            mipLevelCount: mipLevels,
            sampleCount
        };

        switch (type) {
            case EN_TEX_TYPE.TEXTURE_1D:
                this._texDesc.dimension = '1d';
                (this._texDesc.size as GPUExtent3DDictStrict).depthOrArrayLayers = 1;
                break;
            case EN_TEX_TYPE.TEXTURE_2D:
                this._texDesc.dimension = '2d';
                (this._texDesc.size as GPUExtent3DDictStrict).depthOrArrayLayers = arraySize;
                break;
            case EN_TEX_TYPE.TEXTURE_3D:
                this._texDesc.dimension = '3d';
                (this._texDesc.size as GPUExtent3DDictStrict).depthOrArrayLayers = depth;
                break;
            default:
                this._texDesc.dimension = '2d';
                break;
        }

        if (usage === EN_USAGE.READBACK || usage === EN_USAGE.UPLOAD) {
            throw new Error('not implemented');
        } else {
            this._resource = this._device.createTexture(this._texDesc);
        }

        // copy buffer to image
        if (data.length > 0) {
            this._createFromBuffer(data, this._device.queue);
        }
    }

    public getDesc(): TextureDesc {
        return this._desc;
    }

    public getResource(): GPUTexture {
        return this._resource;
    }

    public resize(width: number, height: number): void {
        this._resource.destroy();
        this._desc.width = width;
        this._desc.height = height;
        this._texDesc.size = { width, height, depthOrArrayLayers: this._desc.depth * this._desc.arraySize };
        this._resource = this._device.createTexture(this._texDesc);
    }

    public destroy(): void {
        this._resource.destroy();
    }

    private _createFromBuffer(data: SubresourceData[], queue: GPUQueue): void {
        // let index = 0;

        // for (let layer = 0; layer < this._desc.arraySize; layer++) {
        //     let { width } = this._desc;
        //     let { height } = this._desc;
        //     let { depth } = this._desc;

        // for (let mip = 0; mip < this._desc.mipLevels; mip++) {
        //     const subresourceData = data[index++];

        //     const destination: GPUTexelCopyTextureInfo = {
        //         texture: this._resource,
        //         mipLevel: mip,
        //         origin: { x: 0, y: 0, z: layer },
        //         aspect: 'all',
        //     };

        //     const dataLayout: GPUTexelCopyBufferLayout = {
        //         offset: 0,
        //         bytesPerRow: width * getFormatStride(this._desc.format),
        //         rowsPerImage: height,
        //     };

        //     const writeSize: GPUExtent3DStrict = { width, height, depthOrArrayLayers: depth };

        //     const dataSize = dataLayout.bytesPerRow * dataLayout.rowsPerImage;

        //     const d: GPUAllowSharedBufferSource = {};

        //     queue.writeTexture(destination, d, dataLayout, writeSize);

        //     width = Math.max(1, width / 2);
        //     height = Math.max(1, height / 2);
        //     depth = Math.max(1, depth / 2);
        // }
        // }
    }
}
