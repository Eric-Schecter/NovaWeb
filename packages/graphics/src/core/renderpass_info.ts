import { EN_FORMAT } from './graphics';
import { EN_RENDERTARGET_TYPE, RenderPassImage } from './renderpass_image';

export class RenderPassInfo {
    public dsFormat = EN_FORMAT.UNKNOWN;

    public sampleCount = 1;

    public rtFormats: EN_FORMAT[] = [];

    public constructor(format: EN_FORMAT, depthFormat?: EN_FORMAT);

    public constructor(images: RenderPassImage[], b?: unknown);

    public constructor(a: RenderPassImage[] | EN_FORMAT, b?: EN_FORMAT) {
        if (Array.isArray(a)) {
            for (const image of a) {
                const desc = image.texture.getDesc();
                switch (image.type) {
                    case EN_RENDERTARGET_TYPE.RENDERTARGET:
                        this.rtFormats.push(desc.format);
                        this.sampleCount = desc.sampleCount;
                        break;
                    case EN_RENDERTARGET_TYPE.DEPTH_STENCIL:
                        this.dsFormat = desc.format;
                        this.sampleCount = desc.sampleCount;
                        break;
                    default:
                        break;
                }
            }
        } else {
            this.rtFormats.push(a);
            if (b) {
                this.dsFormat = b;
            }

        }
    }
}
