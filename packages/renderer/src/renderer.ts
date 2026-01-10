import { EN_BIND_FLAG, EN_COMPARISION_FUNC, EN_FILTER, EN_RESOURCE_MISC_FLAG, EN_SAMPLER_BORDER_COLOR, EN_TEXTURE_ADDRESS_MODE,
     EN_USAGE, GPUBufferDesc, GraphicsDevice, Sampler, SamplerDesc, WGPUTexture } from "@eric-schecter/graphics";

export abstract class Renderer {
    protected _sampler: Sampler;

    protected _blackTexture: WGPUTexture;

    public constructor(protected _graphicsDevice: GraphicsDevice) {
        // linear sampler
        {
            const desc: SamplerDesc = {
                filter: EN_FILTER.MIN_MAG_MIP_LINEAR,
                addressU: EN_TEXTURE_ADDRESS_MODE.WRAP,
                addressV: EN_TEXTURE_ADDRESS_MODE.WRAP,
                addressW: EN_TEXTURE_ADDRESS_MODE.WRAP,
                // mipLodBias: 0,
                maxAnisotropy: 0,
                comparisonFunc: EN_COMPARISION_FUNC.NEVER,
                borderColor: EN_SAMPLER_BORDER_COLOR.OPAQUE_BLACK,
                minLod: 0,
                maxLod: 1000.0,
            };

            this._sampler = this._graphicsDevice.createSampler(desc);
        }

        this._createDummyTextures();
    }

    protected _setupUniformBuffer(data: number[], name = '') {
        const color = new Float32Array(data);
        const desc: GPUBufferDesc = {
            size: color.byteLength,
            name,
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.CONSTANT_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: color.byteLength / Float32Array.BYTES_PER_ELEMENT,
        }
        return this._graphicsDevice.createBuffer(desc, color);
    }

    private _createDummyTextures(){
        // this._blackTexture = this._graphicsDevice.createTexture({

        // });
    }
}
