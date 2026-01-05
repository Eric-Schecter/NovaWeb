export class Shader {
    private _shaderModule: GPUShaderModule;

    private constructor(code: string, path: string, device: GPUDevice, private _layoutBindings: GPUBindGroupLayoutEntry[]) {
        this._shaderModule = device.createShaderModule({ code, label: path });
    }

    public static async create(path: string, device: GPUDevice, layoutBindings: GPUBindGroupLayoutEntry[] = []): Promise<Shader> {
        const code = await fetch(path)
            .then((res) => res.text())
            .catch((err) => console.error(err));
        if (!code) {
            throw new Error('load shader failed');
        }
        return new Shader(code, path, device, layoutBindings);
    }

    public get resource(): GPUShaderModule {
        return this._shaderModule;
    }

    public get layoutBindings(): GPUBindGroupLayoutEntry[] {
        return this._layoutBindings;
    }
}
