import { EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, EN_USAGE } from "./graphics";
import { GraphicsDevice } from "./graphics_device";
import { RenderCommandBuffer } from "./render_command_buffer";
import { WGPUBuffer } from "./resources";

export class CopyCommandBuffer {
    private _staingBuffer: WGPUBuffer;

    private _commandBuffer: RenderCommandBuffer;

    public constructor(private _graphicsDevice: GraphicsDevice, usage: EN_USAGE, size: number) {
        this._staingBuffer = this._graphicsDevice.createBuffer({
            size,
            name: 'staging buffer',
            usage,
            bindFlags: EN_BIND_FLAG.NONE,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: size / Float32Array.BYTES_PER_ELEMENT,
        })

        this._commandBuffer = new RenderCommandBuffer();
    }

    public get stagingBuffer() {
        return this._staingBuffer;
    }

    public begin() {
        this._commandBuffer.commandEncoder = this._graphicsDevice.device.createCommandEncoder({
            label: `copy cmd`,
        });

        return this._commandBuffer;
    }

    public end() {
        this._staingBuffer.resource.unmap();

        const commandBuffer = this._commandBuffer.commandEncoder.finish();

        this._graphicsDevice.device.queue.submit([commandBuffer]);

        // this._graphicsDevice.device.queue.onSubmittedWorkDone();

        // this._staingBuffer.destroy();
    }
}
