import {
    BlendState, DepthStencilState, EN_BIND_FLAG, EN_BLEND, EN_BLEND_OP, EN_COLOR_WRITE,
    EN_COMPARISION_FUNC, EN_CULL_MODE, EN_DEPTH_WRITE_MASK, EN_FILL_MODE, EN_FORMAT,
    EN_PRIMITIVE_TOPOLOGY, EN_RESOURCE_MISC_FLAG, EN_RESOURCE_STATE, EN_STENCIL_OP,
    EN_TEX_TYPE, EN_USAGE, getFormatStride, GraphicsDevice, GraphicsPipeline, RasterizerState,
    SubresourceData, TextureDesc, WGPUBuffer, WGPUTexture
} from "graphics";
import { Renderer } from "./renderer";
import { RenderCommandBuffer } from "graphics/src/core/render_command_buffer";
import { mat4, vec3 } from "gl-matrix";
import HDRjs from 'hdr.js';

export class SkyRenderer extends Renderer {
    private _envTexture: WGPUTexture;
    // private _envrenderingColorTexture: WGPUTexture;
    // private _envrenderingDepthTexture: WGPUTexture;

    private _cameraUniformBuffer: WGPUBuffer;

    private _cameraUniform = new Float32Array(20);

    private _skyPipeline: GraphicsPipeline;

    // private _skyEnvPipeline: GraphicsPipeline;

    public constructor(graphicsDevice: GraphicsDevice) {
        super(graphicsDevice);
        this._cameraUniformBuffer = this._setupUniformBuffer(Array.from(this._cameraUniform), 'camera');
        this._setupPipeline();
    }

    public async load(url: string) {
        const res = await HDRjs.load(url).then(res => res).catch(err => console.error(err));

        if (res) {
            const { width, height, rgbFloat } = res;

            const desc: TextureDesc = {
                type: EN_TEX_TYPE.TEXTURE_2D,
                width,
                height,
                depth: 1,
                arraySize: 1,
                mipLevels: 1,
                format: EN_FORMAT.R32G32B32A32_FLOAT,
                sampleCount: 1,
                usage: EN_USAGE.DEFAULT,
                bindFlags: EN_BIND_FLAG.SHADER_RESOURCE,
                miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
                clear: {},
                layout: EN_RESOURCE_STATE.SHADER_RESOURCE,
                name: url,
            };

            const rgba = new Float32Array(width * height * 4);
            for (let i = 0; i < width * height; i++) {
                rgba[i * 4 + 0] = rgbFloat[i * 3 + 0]; // R
                rgba[i * 4 + 1] = rgbFloat[i * 3 + 1]; // G
                rgba[i * 4 + 2] = rgbFloat[i * 3 + 2]; // B
                rgba[i * 4 + 3] = 1.0;                // A
            }
            const data: SubresourceData = {
                dataPtr: rgba,
                rowRitch: width * getFormatStride(desc.format),
                slicePitch: 0
            };
            this._envTexture = this._graphicsDevie.createTexture(desc, [data]);
        }
    }

    public update(pos: vec3, view: mat4, proj: mat4) {
        const inverse_view_projection = mat4.invert(mat4.create(), mat4.mul(mat4.create(), proj, view));
        if (inverse_view_projection) {
            this._cameraUniform.set(inverse_view_projection);
            this._cameraUniform.set(pos, inverse_view_projection.length);
            this._cameraUniformBuffer.update(this._cameraUniform);
        }
    }

    public renderEnvMap(cmd: RenderCommandBuffer) {
        // if (this._envTexture) {
        //     const cmd = this._graphicsDevie.beginCommand('cmd0');
        //     this._graphicsDevie.beginEvent(cmd, "render envmap");
        //     this._graphicsDevie.beginRenderPass(cmd, [
        //         RenderPassImage.renderTarget(this._envrenderingColorTexture),
        //         RenderPassImage.depthStencil(this._envrenderingDepthTexture)
        //     ]);
        //     this._graphicsDevie.bindPipeline(cmd, this._skyEnvPipeline);
        //     this._graphicsDevie.bindResource(cmd, this._cameras, 1);
        //     this._graphicsDevie.bindResource(cmd, this._envTexture, 2);
        //     this._graphicsDevie.bindSampler(cmd, this._sampler, 2);
        //     this._graphicsDevie.drawInstanced(cmd, 240, 6, 0, 0);
        //     this._graphicsDevie.endRenderPass(cmd);
        //     this._graphicsDevie.endEvent(cmd);
        // }

        // todo: mipmap
    }

    public render(cmd: RenderCommandBuffer) {
        if (!this._skyPipeline) {
            return;
        }
        this._graphicsDevie.bindPipeline(cmd, this._skyPipeline);
        this._graphicsDevie.bindSampler(cmd, this._sampler, 0);
        this._graphicsDevie.bindResource(cmd, this._envTexture, 1);
        this._graphicsDevie.bindResource(cmd, this._cameraUniformBuffer, 2);
        this._graphicsDevie.draw(cmd, 3);
    }

    private async _setupPipeline() {
        const bs: BlendState = {
            renderTarget: [
                {
                    srcBlend: EN_BLEND.SRC_ALPHA,
                    destBlend: EN_BLEND.INV_SRC_ALPHA,
                    blendOp: EN_BLEND_OP.ADD,
                    srcBlendAlpha: EN_BLEND.ONE,
                    destBlendAlpha: EN_BLEND.INV_SRC_ALPHA,
                    blendOpAlpha: EN_BLEND_OP.ADD,
                    blendEnable: false,
                    renderTargetWriteMask: EN_COLOR_WRITE.ENABLE_ALL
                }
            ],
            alphaToCoverageEnable: false,
            independentBlendEnable: false,
        };

        const rs: RasterizerState = {
            fillMode: EN_FILL_MODE.SOLID,
            cullMode: EN_CULL_MODE.NONE, // todo: Front
            depthBias: 0,
            depthBiasClamp: 0,
            slopeScaledDepthBias: 0,
            depthClipEnable: false,
            multisampleEnable: true,
            antialiasedLineEnable: false,
            conservativeRasterizationEnable: false,

            forcedSampleCount: 0,
            lineWidth: 1,
            frontCounterClockwise: true,
        };

        const dss: DepthStencilState = {
            depthEnable: true,
            stencilEnable: false,
            depthBoundsTestEnable: false,
            depthWriteMask: EN_DEPTH_WRITE_MASK.ZERO,
            depthFunc: EN_COMPARISION_FUNC.LESS_EQUAL,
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

        {
            const [vsFullScreen, psStaticSky] = await Promise.all([this._graphicsDevie.createShader('shaders/fullscreen_vs.wgsl'), this._graphicsDevie.createShader('shaders/sky/sky_static_ps.wgsl')]);

            this._skyPipeline = this._graphicsDevie.createPipeline({
                vs: vsFullScreen,
                ps: psStaticSky,
                topology: EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST,

                bs,
                rs,
                dss,

                patchControlPoints: 1,

                sampleMask: 0xFFFFFFFF,
                name: 'sky',
            });
        }

        // {
        //     const [vs, ps] = await Promise.all([this._graphicsDevie.createShader('shaders/sky/envmap_sky_static_vs.wgsl'), this._graphicsDevie.createShader('shaders/sky/envmap_sky_static_ps.wgsl')]);

        //     this._skyEnvPipeline = this._graphicsDevie.createPipeline({
        //         vs,
        //         ps,
        //         topology: EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST,

        //         bs,
        //         rs,
        //         dss,

        //         patchControlPoints: 1,

        //         sampleMask: 0xFFFFFFFF,
        //         name: 'sky env map',
        //     });
        // }
    }
}
