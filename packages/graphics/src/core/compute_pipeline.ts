import { Shader } from './resources/shader';

export class ComputePipeline {
    public constructor(private _shader: Shader) {
        //
    }

    public getShader(): Shader {
        return this._shader;
    }
}
