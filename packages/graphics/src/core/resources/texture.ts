import {
    ClearValue,
    convertFormatToWGPU,
    EN_BIND_FLAG,
    EN_FORMAT,
    EN_RESOURCE_MISC_FLAG,
    EN_RESOURCE_STATE,
    EN_USAGE,
    // Swizzle,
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

    // swizzle: Swizzle;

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

    private _depthOrArray: number;

    // public srv?: GPUTextureView;
    // public uav?: GPUTextureView;
    // public rtv?: GPUTextureView;
    // public dsv?: GPUTextureView;
    // public subresourcesSRV: GPUTextureView[] = [];
    // public subresourcesUAV: GPUTextureView[] = [];
    // public subresourcesRTV: GPUTextureView[] = [];
    // public subresourcesDSV: GPUTextureView[] = [];

    public constructor(private _desc: TextureDesc, private _device: GPUDevice) {
        super();
        this.type = EN_TYPE.TEXTURE;

        const { name, width, height, depth, arraySize, format, bindFlags, miscFlags, mipLevels, sampleCount, type, usage } = this._desc;

        this._texDesc = {
            label: name,
            size: { width, height },
            format: convertFormatToWGPU(format),
            usage: getImageUsage(bindFlags),
            mipLevelCount: mipLevels,
            sampleCount,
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

        this._depthOrArray = (this._texDesc.size as GPUExtent3DDictStrict).depthOrArrayLayers || 1;

        if (miscFlags == EN_RESOURCE_MISC_FLAG.TEXTURECUBE && arraySize !== 6) {
            throw new Error('cube map array must be 6');
        }

        if (usage === EN_USAGE.READBACK || usage === EN_USAGE.UPLOAD) {
            throw new Error('not implemented');
        } else {
            this._resource = this._device.createTexture(this._texDesc);
        }
    }

    public get desc(): TextureDesc {
        return this._desc;
    }

    public get resource(): GPUTexture {
        return this._resource;
    }

    public get depthOrArray(): number {
        return this._depthOrArray;
    }

    public resize(width: number, height: number): void {
        this._resource.destroy();
        this._desc.width = width;
        this._desc.height = height;
        this._texDesc.size = { width, height, depthOrArrayLayers: this._depthOrArray };
        this._resource = this._device.createTexture(this._texDesc);
    }

    public destroy(): void {
        this._resource.destroy();
    }
}
