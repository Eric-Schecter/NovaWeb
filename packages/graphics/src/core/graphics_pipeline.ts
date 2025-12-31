import {
    BlendState,
    convertBlend,
    convertBlendOp,
    convertComparisonFunc,
    convertCullMode,
    convertFormatToWGPU,
    convertStencilOp,
    convertTopology,
    convertVertexFormat,
    DepthStencilState,
    EN_COLOR_WRITE,
    EN_DEPTH_WRITE_MASK,
    EN_FORMAT,
    EN_INPUT_CLASSIFICATION,
    EN_PRIMITIVE_TOPOLOGY,
    getFormatStride,
    InputLayout,
    RasterizerState,
} from './graphics';
import { RenderPassInfo } from './renderpass_info';
import { Shader } from './resources';

export type PipelineDesc = {
    vs: Shader;
    ps?: Shader;

    topology: EN_PRIMITIVE_TOPOLOGY;

    il?: InputLayout;
    bs: BlendState;
    rs: RasterizerState;
    dss: DepthStencilState;
    patchControlPoints: number;

    sampleMask: number;
    name: string;
};

export class GraphicsPipeline {
    private _pipeline?: GPURenderPipeline;

    private _pipelineInfo: GPURenderPipelineDescriptor;

    public constructor(protected _desc: PipelineDesc, device: GPUDevice, renderPassInfo?: RenderPassInfo) {
        const {
            name,
            vs,
            topology,
            rs: { frontCounterClockwise, depthClipEnable, cullMode },
        } = this._desc;

        const vertexInput = this._setupVertexInput();

        this._pipelineInfo = {
            label: name,
            layout: 'auto',
            vertex: {
                module: vs.getResource(),
                entryPoint: 'main',
                buffers: vertexInput,
            },
        };

        this._pipelineInfo.primitive = {
            topology: convertTopology(topology),
            frontFace: frontCounterClockwise ? 'ccw' : 'cw',
            cullMode: convertCullMode(cullMode),
            unclippedDepth: depthClipEnable,
        };

        if (renderPassInfo) {
            this.createPipeline(renderPassInfo, device);
        }
    }

    public getDesc(): PipelineDesc {
        return this._desc;
    }

    public getResource(): GPURenderPipeline | undefined {
        return this._pipeline;
    }

    public createPipeline(renderPassInfo: RenderPassInfo, device: GPUDevice): void {
        // blend attachments
        const colorTargets: GPUColorTargetState[] = [];
        const { rtFormats, dsFormat, sampleCount } = renderPassInfo;
        const {
            bs: { independentBlendEnable, renderTarget },
            ps,
        } = this._desc;
        for (let i = 0; i < rtFormats.length; ++i) {
            const attachmentIndex = independentBlendEnable ? i : 0;

            const {
                renderTargetWriteMask,
                blendEnable,
                srcBlend,
                destBlend,
                srcBlendAlpha,
                destBlendAlpha,
                blendOp,
                blendOpAlpha,
            } = renderTarget[attachmentIndex];

            let colorWrite = 0;
            if (renderTargetWriteMask & EN_COLOR_WRITE.ENABLE_RED) {
                colorWrite |= GPUColorWrite.RED;
            }
            if (renderTargetWriteMask & EN_COLOR_WRITE.ENABLE_GREEN) {
                colorWrite |= GPUColorWrite.GREEN;
            }
            if (renderTargetWriteMask & EN_COLOR_WRITE.ENABLE_BLUE) {
                colorWrite |= GPUColorWrite.BLUE;
            }
            if (renderTargetWriteMask & EN_COLOR_WRITE.ENABLE_ALPHA) {
                colorWrite |= GPUColorWrite.ALPHA;
            }

            const colorTarget: GPUColorTargetState = {
                format: convertFormatToWGPU(renderPassInfo.rtFormats[i]),
                writeMask: colorWrite,
            };

            if (blendEnable) {
                colorTarget.blend = {
                    color: {
                        srcFactor: convertBlend(srcBlend),
                        dstFactor: convertBlend(destBlend),
                        operation: convertBlendOp(blendOp),
                    },
                    alpha: {
                        srcFactor: convertBlend(srcBlendAlpha),
                        dstFactor: convertBlend(destBlendAlpha),
                        operation: convertBlendOp(blendOpAlpha),
                    },
                };
            }

            colorTargets.push(colorTarget);
        }

        if (ps) {
            this._pipelineInfo.fragment = {
                module: ps.getResource(),
                entryPoint: 'main',
                targets: colorTargets,
            };
        }

        if (dsFormat != EN_FORMAT.UNKNOWN) {
            this._pipelineInfo.depthStencil = this._setupDepthStencilInfo(dsFormat);
        }

        if (sampleCount > 1 && this._desc.rs.multisampleEnable) {
            const multisampleState: GPUMultisampleState = {};
            // multisampleState.alphaToCoverageEnabled = ;
            multisampleState.count = sampleCount;
            // multisampleState.mask = ;

            this._pipelineInfo.multisample = multisampleState;
        }

        this._pipeline = device.createRenderPipeline(this._pipelineInfo);
    }

    private _setupDepthStencilInfo(depthFormat: EN_FORMAT): GPUDepthStencilState | undefined {
        const { dss, rs } = this._desc;

        if (!dss) {
            return undefined;
        }
        const { depthEnable, stencilEnable, depthWriteMask, depthFunc, frontFace, backFace } = dss;
        if (!depthEnable && !stencilEnable) {
            return undefined;
        }
        const { depthBias, depthBiasClamp, slopeScaledDepthBias } = rs;

        if (depthEnable) {
            const depthStencil: GPUDepthStencilState = {
                depthWriteEnabled: depthWriteMask !== EN_DEPTH_WRITE_MASK.ZERO,
                depthCompare: convertComparisonFunc(depthFunc),
                depthBias,
                depthBiasClamp,
                depthBiasSlopeScale: slopeScaledDepthBias,
                format: convertFormatToWGPU(depthFormat),
            };

            if (stencilEnable) {
                depthStencil.stencilFront!.compare = convertComparisonFunc(frontFace.stencilFunc);
                depthStencil.stencilFront!.passOp = convertStencilOp(frontFace.stencilPassOp);
                depthStencil.stencilFront!.failOp = convertStencilOp(frontFace.stencilFailOp);
                depthStencil.stencilFront!.depthFailOp = convertStencilOp(frontFace.stencilDepthFailOp);

                depthStencil.stencilBack!.compare = convertComparisonFunc(backFace.stencilFunc);
                depthStencil.stencilBack!.passOp = convertStencilOp(backFace.stencilPassOp);
                depthStencil.stencilBack!.failOp = convertStencilOp(backFace.stencilFailOp);
                depthStencil.stencilBack!.depthFailOp = convertStencilOp(backFace.stencilDepthFailOp);
            }

            return depthStencil;
        }

        return undefined;
    }

    private _setupVertexInput() {
        const bufferLayouts: GPUVertexBufferLayout[] = [];

        const { il } = this._desc;

        if (il) {
            const { elements } = il;
            for (const x of elements) {
                // one vertex for now
                const bufferLayout: GPUVertexBufferLayout = {
                    arrayStride: getFormatStride(x.format),
                    attributes: [
                        {
                            format: convertVertexFormat(x.format),
                            offset: x.alignedByteOffset,
                            shaderLocation: x.semanticIndex,
                        },
                    ],
                    stepMode: x.inputSlotClass === EN_INPUT_CLASSIFICATION.PER_VERTEX_DATA ? 'vertex' : 'instance',
                };

                bufferLayouts.push(bufferLayout);
            }
        }

        return bufferLayouts;
    }
}
