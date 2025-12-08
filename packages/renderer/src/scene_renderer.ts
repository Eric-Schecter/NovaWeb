import { GraphicsDevice, Pipeline, BlendState, DepthStencilState, EN_BLEND, EN_BLEND_OP, EN_COLOR_WRITE, EN_COMPARISION_FUNC, EN_CULL_MODE, EN_DEPTH_WRITE_MASK, EN_FILL_MODE, EN_PRIMITIVE_TOPOLOGY, EN_STENCIL_OP, RasterizerState, InputLayout, EN_FORMAT, APPEND_ALIGNED_ELEMENT, EN_INPUT_CLASSIFICATION, EN_BIND_FLAG, EN_RESOURCE_MISC_FLAG, EN_USAGE } from 'graphics';
import { GPUBufferDesc, WGPUBuffer } from 'graphics/src/core/resources';

export class SceneRenderer {
    private _pipeline?: Pipeline;

    private _buffer: WGPUBuffer;

    public constructor(private _graphicsDevie: GraphicsDevice) {
        this._init();

        const vertexData = [
            -0.5, -0.5, 0.0,
            0.5, -0.5, 0.0,
            0.0, 0.5, 0.0,
        ];
        const size = vertexData.length * 4;

        const desc: GPUBufferDesc = {
            size,
            name: 'triangle vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.VERTEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
        }

        this._buffer = this._graphicsDevie.createBuffer(desc, vertexData);
    }

    public render(): void {
        if (this._pipeline) {
            const cmd = this._graphicsDevie.beginCommand('cmd');
            this._graphicsDevie.beginEvent(cmd, 'render');
            this._graphicsDevie.beginRenderPass(cmd);
            this._graphicsDevie.bindPipeline(cmd, this._pipeline);
            this._graphicsDevie.bindVertexBuffer(cmd, this._buffer, 0);
            this._graphicsDevie.draw(cmd, 3);
            this._graphicsDevie.endRenderPass(cmd);
            this._graphicsDevie.endEvent(cmd);

            this._graphicsDevie.submit();
        }
        requestAnimationFrame(() => this.render());
    }

    public destroy(): void {
        this._buffer.destroy();
    }

    private async _init() {
        // const [vs, ps] = await Promise.all([this._graphicsDevie.createShader('shaders/fullscreen_vs.wgsl'), this._graphicsDevie.createShader('shaders/color_ps.wgsl')]);
        const [vs, ps] = await Promise.all([this._graphicsDevie.createShader('shaders/triangle_vs.wgsl'), this._graphicsDevie.createShader('shaders/color_ps.wgsl')]);

        const il: InputLayout = {
            elements: [
                {
                    semanticIndex: 0,
                    format: EN_FORMAT.R32G32B32_FLOAT,
                    alignedByteOffset: APPEND_ALIGNED_ELEMENT,
                    inputSlotClass: EN_INPUT_CLASSIFICATION.PER_VERTEX_DATA
                },
                // {
                //     "TEXCOORD",
                //     0,
                //     Rendering:: Format:: R32G32_FLOAT,
                //         0,
                //         Rendering:: InputLayout:: APPEND_ALIGNED_ELEMENT,
                //             Rendering:: InputClassification:: PER_VERTEX_DATA
                // },
                // {
                //     "COLOR",
                //     0,
                //     Rendering:: Format:: R8G8B8A8_UNORM,
                //         0,
                //         Rendering:: InputLayout:: APPEND_ALIGNED_ELEMENT,
                //             Rendering:: InputClassification:: PER_VERTEX_DATA
                // },
            ]
        };

        const dss: DepthStencilState = {
            depthEnable: true,
            stencilEnable: false,
            depthBoundsTestEnable: false,
            depthWriteMask: EN_DEPTH_WRITE_MASK.ZERO,
            depthFunc: EN_COMPARISION_FUNC.EQUAL,
            stencilReadMask: 0,
            stencilWriteMask: 0xff,
            frontFace: {
                stencilFunc: EN_COMPARISION_FUNC.ALWAYS,
                stencilPassOp: EN_STENCIL_OP.REPLACE,
                stencilFailOp: EN_STENCIL_OP.KEEP,
                stencilDepthFailOp: EN_STENCIL_OP.KEEP,
            },
            backFace: {
                stencilFunc: EN_COMPARISION_FUNC.ALWAYS,
                stencilPassOp: EN_STENCIL_OP.REPLACE,
                stencilFailOp: EN_STENCIL_OP.KEEP,
                stencilDepthFailOp: EN_STENCIL_OP.KEEP,
            }
        };

        const rs: RasterizerState = {
            fillMode: EN_FILL_MODE.SOLID,
            cullMode: EN_CULL_MODE.NONE,
            depthBias: 0,
            depthBiasClamp: 0,
            slopeScaledDepthBias: 0,
            depthClipEnable: false, // not supported
            multisampleEnable: false,
            antialiasedLineEnable: false,
            conservativeRasterizationEnable: false,
            forcedSampleCount: 0,
            lineWidth: 1,
            frontCounterClockwise: true,
        };

        const bs: BlendState = {
            renderTarget: [
                {
                    srcBlend: EN_BLEND.SRC_ALPHA,
                    destBlend: EN_BLEND.INV_SRC_ALPHA,
                    blendOp: EN_BLEND_OP.ADD,
                    srcBlendAlpha: EN_BLEND.ONE,
                    destBlendAlpha: EN_BLEND.INV_SRC_ALPHA,
                    blendOpAlpha: EN_BLEND_OP.ADD,
                    blendEnable: true,
                    renderTargetWriteMask: EN_COLOR_WRITE.ENABLE_ALL
                }
            ],
            alphaToCoverageEnable: false,
            independentBlendEnable: false,
        };

        this._pipeline = this._graphicsDevie.createPipeline({
            vs,
            ps,
            topology: EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST,

            il,
            bs,
            rs,
            dss,
            patchControlPoints: 1,

            sampleMask: 0xFFFFFFFF,
            name: 'color',
        })
    }
}
