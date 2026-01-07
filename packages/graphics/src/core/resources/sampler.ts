import {
    convertComparisonFunc,
    convertTextureAddressMode,
    EN_COMPARISION_FUNC,
    EN_FILTER,
    EN_SAMPLER_BORDER_COLOR,
    EN_TEXTURE_ADDRESS_MODE,
} from '../graphics';

export type SamplerDesc = {
    filter: EN_FILTER;
    addressU: EN_TEXTURE_ADDRESS_MODE;
    addressV: EN_TEXTURE_ADDRESS_MODE;
    addressW: EN_TEXTURE_ADDRESS_MODE;
    // mipLodBias: number;
    maxAnisotropy: number;
    comparisonFunc: EN_COMPARISION_FUNC;
    borderColor: EN_SAMPLER_BORDER_COLOR;
    minLod: number;
    maxLod: number;
};

export class Sampler {
    private _resource: GPUSampler;

    public constructor(protected _desc: SamplerDesc, device: GPUDevice) {
        const { addressU, addressV, addressW, minLod, maxLod, filter, comparisonFunc, maxAnisotropy } = this._desc;
        const samplerDesc: GPUSamplerDescriptor = {
            addressModeU: convertTextureAddressMode(addressU),
            addressModeV: convertTextureAddressMode(addressV),
            addressModeW: convertTextureAddressMode(addressW),
            lodMinClamp: minLod,
            lodMaxClamp: maxLod,
        };

        switch (filter) {
            case EN_FILTER.MIN_MAG_MIP_POINT:
            case EN_FILTER.MINIMUM_MIN_MAG_MIP_POINT:
            case EN_FILTER.MAXIMUM_MIN_MAG_MIP_POINT:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'nearest';
                break;

            case EN_FILTER.MIN_MAG_POINT_MIP_LINEAR:
            case EN_FILTER.MINIMUM_MIN_MAG_POINT_MIP_LINEAR:
            case EN_FILTER.MAXIMUM_MIN_MAG_POINT_MIP_LINEAR:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'linear';
                break;

            case EN_FILTER.MIN_POINT_MAG_LINEAR_MIP_POINT:
            case EN_FILTER.MINIMUM_MIN_POINT_MAG_LINEAR_MIP_POINT:
            case EN_FILTER.MAXIMUM_MIN_POINT_MAG_LINEAR_MIP_POINT:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'nearest';
                break;

            case EN_FILTER.MIN_POINT_MAG_MIP_LINEAR:
            case EN_FILTER.MINIMUM_MIN_POINT_MAG_MIP_LINEAR:
            case EN_FILTER.MAXIMUM_MIN_POINT_MAG_MIP_LINEAR:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                break;

            case EN_FILTER.MIN_LINEAR_MAG_MIP_POINT:
            case EN_FILTER.MINIMUM_MIN_LINEAR_MAG_MIP_POINT:
            case EN_FILTER.MAXIMUM_MIN_LINEAR_MAG_MIP_POINT:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'nearest';
                break;

            case EN_FILTER.MIN_LINEAR_MAG_POINT_MIP_LINEAR:
            case EN_FILTER.MINIMUM_MIN_LINEAR_MAG_POINT_MIP_LINEAR:
            case EN_FILTER.MAXIMUM_MIN_LINEAR_MAG_POINT_MIP_LINEAR:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'linear';
                break;

            case EN_FILTER.MIN_MAG_LINEAR_MIP_POINT:
            case EN_FILTER.MINIMUM_MIN_MAG_LINEAR_MIP_POINT:
            case EN_FILTER.MAXIMUM_MIN_MAG_LINEAR_MIP_POINT:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'nearest';
                break;

            case EN_FILTER.MIN_MAG_MIP_LINEAR:
            case EN_FILTER.MINIMUM_MIN_MAG_MIP_LINEAR:
            case EN_FILTER.MAXIMUM_MIN_MAG_MIP_LINEAR:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                break;

            case EN_FILTER.ANISOTROPIC:
            case EN_FILTER.MINIMUM_ANISOTROPIC:
            case EN_FILTER.MAXIMUM_ANISOTROPIC:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.maxAnisotropy = maxAnisotropy;
                break;

            case EN_FILTER.COMPARISON_MIN_MAG_MIP_POINT:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'nearest';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_MAG_POINT_MIP_LINEAR:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_POINT_MAG_LINEAR_MIP_POINT:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'nearest';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_POINT_MAG_MIP_LINEAR:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_LINEAR_MAG_MIP_POINT:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'nearest';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_LINEAR_MAG_POINT_MIP_LINEAR:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_MAG_LINEAR_MIP_POINT:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'nearest';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_MIN_MAG_MIP_LINEAR:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            case EN_FILTER.COMPARISON_ANISOTROPIC:
                samplerDesc.minFilter = 'linear';
                samplerDesc.magFilter = 'linear';
                samplerDesc.mipmapFilter = 'linear';
                samplerDesc.maxAnisotropy = this._desc.maxAnisotropy;
                samplerDesc.compare = convertComparisonFunc(comparisonFunc);
                break;

            default:
                samplerDesc.minFilter = 'nearest';
                samplerDesc.magFilter = 'nearest';
                samplerDesc.mipmapFilter = 'nearest';
                break;
        }

        this._resource = device.createSampler(samplerDesc);
    }

    public getDesc(): SamplerDesc {
        return this._desc;
    }

    public getResource(): GPUSampler {
        return this._resource;
    }
}
