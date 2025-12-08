import { GraphicsResourceBase } from './base';

export enum EN_TYPE {
    UNKNOWN_TYPE,
    BUFFER,
    TEXTURE,
    // RAYTRACING_ACCELERATION_STRUCTURE,
}

export abstract class GPUResource extends GraphicsResourceBase {
    public type = EN_TYPE.UNKNOWN_TYPE;

    protected mappedData: ArrayBuffer;

    public abstract destroy(): void;
}
