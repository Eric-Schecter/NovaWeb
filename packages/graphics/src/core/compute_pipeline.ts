import { Shader } from './resources/shader';

export class ComputePipeline {
    private _pipeline: GPUComputePipeline;

    public constructor(private _shader: Shader, device: GPUDevice) {
        this._pipeline = device.createComputePipeline({
            layout: 'auto',
            compute: {
                module: _shader.resource,
                entryPoint: 'main'
            }
        });
    }

    public get shader(): Shader {
        return this._shader;
    }

    public get resource(): GPUComputePipeline {
        return this._pipeline;
    }
}
