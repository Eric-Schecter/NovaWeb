import { vec4 } from 'gl-matrix';
import { EN_LOAD_OP, EN_STORE_OP } from './renderpass_image';

enum EN_SHADER_DATATYPE {
    NONE,
    FLOAT,
    FLOAT2,
    FLOAT3,
    FLOAT4,
    MAT3,
    MAT4,
    INT,
    INT2,
    INT3,
    INT4,
    UINT,
    BOOL,
}

export const ShaderDataTypeSize = new Map<EN_SHADER_DATATYPE, number>([
    [EN_SHADER_DATATYPE.FLOAT, 4],
    [EN_SHADER_DATATYPE.FLOAT2, 4 * 2],
    [EN_SHADER_DATATYPE.FLOAT3, 4 * 3],
    [EN_SHADER_DATATYPE.FLOAT4, 4 * 4],
    [EN_SHADER_DATATYPE.MAT3, 4 * 3 * 3],
    [EN_SHADER_DATATYPE.MAT4, 4 * 4 * 4],
    [EN_SHADER_DATATYPE.INT, 4],
    [EN_SHADER_DATATYPE.INT2, 4 * 2],
    [EN_SHADER_DATATYPE.INT3, 4 * 3],
    [EN_SHADER_DATATYPE.INT4, 4 * 4],
    [EN_SHADER_DATATYPE.UINT, 4],
    [EN_SHADER_DATATYPE.BOOL, 1],
]);

// // up to the number of times of alignment
// // add alignment - T(1) ensure up to result
// template < typename T >
//      T AlignTo(T value, T alignment)
// {
//     return ((value + alignment - T(1)) / alignment) * alignment;
// }

// // value equals if aligned
// template < typename T >
//      bool IsAligned(T value, T alignment)
// {
//     return value == AlignTo(value, alignment);
// }

export const BUFFERCOUNT = 2;

export enum EN_BLENDMODE {
    BLENDMODE_OPAQUE,
    BLENDMODE_ALPHA,
    BLENDMODE_PREMULTIPLIED,
    BLENDMODE_ADDITIVE,
    BLENDMODE_MULTIPLY,
    BLENDMODE_COUNT,
}

// export enum EN_FILTER {
//     // Include nothing:
//     FILTER_NONE = 0,

//     // Object filtering types:
//     FILTER_OPAQUE = 1 << 0,
//     FILTER_TRANSPARENT = 1 << 1,
//     FILTER_WATER = 1 << 2,
//     FILTER_NAVIGATION_MESH = 1 << 3,
//     FILTER_OBJECT_ALL = FILTER_OPAQUE | FILTER_TRANSPARENT | FILTER_WATER | FILTER_NAVIGATION_MESH,

//     // Other filtering types:
//     FILTER_COLLIDER = 1 << 4,

//     // Include everything:
//     FILTER_ALL = ~0,

//     // These are deprecated namings:
//     RENDERTYPE_VOID = 0,
//     RENDERTYPE_OPAQUE = FILTER_OPAQUE,
//     RENDERTYPE_TRANSPARENT = FILTER_TRANSPARENT,
//     RENDERTYPE_WATER = FILTER_WATER,
//     RENDERTYPE_ALL = FILTER_ALL,
// }

export enum EN_STENCILMODE {
    STENCILMODE_DISABLED,
    STENCILMODE_EQUAL,
    STENCILMODE_LESS,
    STENCILMODE_LESSEQUAL,
    STENCILMODE_GREATER,
    STENCILMODE_GREATEREQUAL,
    STENCILMODE_NOT,
    STENCILMODE_ALWAYS,
    STENCILMODE_COUNT,
}

// todo: not belong to render module, move outside
export enum EN_STENCILREF {
    STENCILREF_EMPTY = 0,
    STENCILREF_DEFAULT = 1,
    STENCILREF_CUSTOMSHADER = 2,
    STENCILREF_OUTLINE = 3,
    STENCILREF_CUSTOMSHADER_OUTLINE = 4,
    STENCILREF_LAST = 15,
}

export enum EN_FORMAT {
    UNKNOWN,

    R32G32B32A32_FLOAT,
    R32G32B32A32_UINT,
    R32G32B32A32_SINT,

    R32G32B32_FLOAT,
    R32G32B32_UINT,
    R32G32B32_SINT,

    R16G16B16A16_FLOAT,
    R16G16B16A16_UNORM,
    R16G16B16A16_UINT,
    R16G16B16A16_SNORM,
    R16G16B16A16_SINT,

    R32G32_FLOAT,
    R32G32_UINT,
    R32G32_SINT,
    D32_FLOAT_S8X24_UINT, // depth (32-bit) + stencil (8-bit) | SRV: R32_FLOAT (default or depth aspect), R8_UINT
    // (stencil aspect)

    R10G10B10A2_UNORM,
    R10G10B10A2_UINT,
    R11G11B10_FLOAT,
    R8G8B8A8_UNORM,
    R8G8B8A8_UNORM_SRGB,
    R8G8B8A8_UINT,
    R8G8B8A8_SNORM,
    R8G8B8A8_SINT,
    B8G8R8A8_UNORM,
    B8G8R8A8_UNORM_SRGB,
    R16G16_FLOAT,
    R16G16_UNORM,
    R16G16_UINT,
    R16G16_SNORM,
    R16G16_SINT,
    D32_FLOAT, // depth (32-bit) | SRV: R32_FLOAT
    R32_FLOAT,
    R32_UINT,
    R32_SINT,
    D24_UNORM,
    D24_UNORM_S8_UINT, // depth (24-bit) + stencil (8-bit) | SRV: R24_INTERNAL (default or depth aspect), R8_UINT
    // (stencil aspect)
    R9G9B9E5_SHAREDEXP,

    R8G8_UNORM,
    R8G8_UINT,
    R8G8_SNORM,
    R8G8_SINT,
    R16_FLOAT,
    D16_UNORM, // depth (16-bit) | SRV: R16_UNORM
    R16_UNORM,
    R16_UINT,
    R16_SNORM,
    R16_SINT,

    R8_UNORM,
    R8_UINT,
    R8_SNORM,
    R8_SINT,

    // Formats that are not usable in render pass must be below because formats in render pass must be encodable as
    // 6 bits:

    BC1_UNORM, // Three color channels (5 bits:6 bits:5 bits), with 0 or 1 bit(s) of alpha
    BC1_UNORM_SRGB, // Three color channels (5 bits:6 bits:5 bits), with 0 or 1 bit(s) of alpha
    BC2_UNORM, // Three color channels (5 bits:6 bits:5 bits), with 4 bits of alpha
    BC2_UNORM_SRGB, // Three color channels (5 bits:6 bits:5 bits), with 4 bits of alpha
    BC3_UNORM, // Three color channels (5 bits:6 bits:5 bits) with 8 bits of alpha
    BC3_UNORM_SRGB, // Three color channels (5 bits:6 bits:5 bits) with 8 bits of alpha
    BC4_UNORM, // One color channel (8 bits)
    BC4_SNORM, // One color channel (8 bits)
    BC5_UNORM, // Two color channels (8 bits:8 bits)
    BC5_SNORM, // Two color channels (8 bits:8 bits)
    BC6H_UF16, // Three color channels (16 bits:16 bits:16 bits) in "half" floating point
    BC6H_SF16, // Three color channels (16 bits:16 bits:16 bits) in "half" floating point
    BC7_UNORM, // Three color channels (4 to 7 bits per channel) with 0 to 8 bits of alpha
    BC7_UNORM_SRGB, // Three color channels (4 to 7 bits per channel) with 0 to 8 bits of alpha

    NV12, // video YUV420; SRV Luminance aspect: R8_UNORM, SRV Chrominance aspect: R8G8_UNORM
}

export enum EN_COLOR_SPACE {
    SRGB, // SDR color space (8 or 10 bits per channel)
    HDR10_ST2084, // HDR10 color space (10 bits per channel)
    HDR_LINEAR, // HDR color space (16 bits per channel)
}

export type ClearValue = { color?: vec4, depth?: number; stencil?: number };

// export enum EN_COMPONENT_SWIZZLE {
//     R,
//     G,
//     B,
//     A,
//     ZERO,
//     ONE,
// }

// export type Swizzle = {
//     r: EN_COMPONENT_SWIZZLE;

//     g: EN_COMPONENT_SWIZZLE;

//     b: EN_COMPONENT_SWIZZLE;

//     a: EN_COMPONENT_SWIZZLE;
// };

export enum EN_BIND_FLAG {
    NONE = 0,
    VERTEX_BUFFER = 1 << 0,
    INDEX_BUFFER = 1 << 1,
    CONSTANT_BUFFER = 1 << 2,
    SHADER_RESOURCE = 1 << 3,
    RENDER_TARGET = 1 << 4,
    DEPTH_STENCIL = 1 << 5,
    UNORDERED_ACCESS = 1 << 6,
    SHADING_RATE = 1 << 7,
}

export enum EN_RESOURCE_MISC_FLAG {
    NONE = 0,
    TEXTURECUBE = 1 << 0,
    INDIRECT_ARGS = 1 << 1,
    BUFFER_RAW = 1 << 2,
    BUFFER_STRUCTURED = 1 << 3,
    RAY_TRACING = 1 << 4,
    PREDICATION = 1 << 5,
    TRANSIENT_ATTACHMENT = 1 << 6, // hint: used in renderpass, without needing to write content to memory
    // (VK_IMAGE_USAGE_TRANSIENT_ATTACHMENT_BIT)
    SPARSE = 1 << 7, // sparse resource without backing memory allocation
    SPARSE_TILE_POOL_BUFFER = 1 << 8, // buffer only, makes it suitable for containing tile memory for sparse buffers
    SPARSE_TILE_POOL_TEXTURE_NON_RT_DS = 1 << 9, // buffer only, makes it suitable for containing tile memory for
    // sparse textures that are non render targets nor depth stencils
    SPARSE_TILE_POOL_TEXTURE_RT_DS = 1 << 10, // buffer only, makes it suitable for containing tile memory for
    // sparse textures that are either render targets or depth stencils
    SPARSE_TILE_POOL = SPARSE_TILE_POOL_BUFFER | SPARSE_TILE_POOL_TEXTURE_NON_RT_DS | SPARSE_TILE_POOL_TEXTURE_RT_DS, // buffer only, makes it suitable for containing tile memory for all kinds
    // of sparse resources. Requires
    // GraphicsDeviceCapability::GENERIC_SPARSE_TILE_POOL to be supported
    TYPED_FORMAT_CASTING = 1 << 11, // enable casting formats between sameexport type and different modifiers: eg. UNORM -> SRGB
    TYPELESS_FORMAT_CASTING = 1 << 12, // enable casting formats to other formats that have the same bit-width and
    // channel layout: eg. R32_FLOAT -> R32_UINT
    VIDEO_DECODE = 1 << 13, // resource is usabe in video decoding operations
    NO_DEFAULT_DESCRIPTORS = 1 << 14, // skips creation of default descriptors for resources
    TEXTURE_COMPATIBLE_COMPRESSION = 1 << 15, // optimization that can enable sampling from compressed textures
    SHARED = 1 << 16, // shared texture
}

export enum EN_RESOURCE_STATE {
    // Common resource states:
    UNDEFINED = 0, // invalid state (don't preserve contents)
    SHADER_RESOURCE = 1 << 0, // shader resource, read only
    SHADER_RESOURCE_COMPUTE = 1 << 1, // shader resource, read only, non-pixel shader
    UNORDERED_ACCESS = 1 << 2, // shader resource, write enabled
    COPY_SRC = 1 << 3, // copy from
    COPY_DST = 1 << 4, // copy to

    // Texture specific resource states:
    RENDERTARGET = 1 << 5, // render target, write enabled
    DEPTHSTENCIL = 1 << 6, // depth stencil, write enabled
    DEPTHSTENCIL_READONLY = 1 << 7, // depth stencil, read only
    SHADING_RATE_SOURCE = 1 << 8, // shading rate control per tile

    // GPUBuffer specific resource states:
    VERTEX_BUFFER = 1 << 9, // vertex buffer, read only
    INDEX_BUFFER = 1 << 10, // index buffer, read only
    CONSTANT_BUFFER = 1 << 11, // constant buffer, read only
    INDIRECT_ARGUMENT = 1 << 12, // argument buffer to DrawIndirect() or DispatchIndirect()
    RAYTRACING_ACCELERATION_STRUCTURE = 1 << 13, // acceleration structure storage or scratch
    PREDICATION = 1 << 14, // storage for predication comparison value

    // Other:
    VIDEO_DECODE_SRC = 1 << 15, // video decode operation source (bitstream buffer or DPB texture)
    VIDEO_DECODE_DST = 1 << 16, // video decode operation destination DPB texture
}

export enum EN_USAGE {
    DEFAULT, // CPU no access, GPU read/write
    UPLOAD, // CPU write, GPU read
    READBACK, // CPU read, GPU write
}

export enum EN_GRAPHICSDEVICE_CAPABILITY {
    NONE = 0,
    TESSELLATION = 1 << 0,
    CONSERVATIVE_RASTERIZATION = 1 << 1,
    RASTERIZER_ORDERED_VIEWS = 1 << 2,
    UAV_LOAD_FORMAT_COMMON = 1 << 3, // eg: R16G16B16A16_FLOAT, R8G8B8A8_UNORM and more common ones
    UAV_LOAD_FORMAT_R11G11B10_FLOAT = 1 << 4,
    RENDERTARGET_AND_VIEWPORT_ARRAYINDEX_WITHOUT_GS = 1 << 5,
    VARIABLE_RATE_SHADING = 1 << 6,
    VARIABLE_RATE_SHADING_TIER2 = 1 << 7,
    MESH_SHADER = 1 << 8,
    RAYTRACING = 1 << 9,
    PREDICATION = 1 << 10,
    SAMPLER_MINMAX = 1 << 11,
    DEPTH_BOUNDS_TEST = 1 << 12,
    SPARSE_BUFFER = 1 << 13,
    SPARSE_TEXTURE2D = 1 << 14,
    SPARSE_TEXTURE3D = 1 << 15,
    SPARSE_NULL_MAPPING = 1 << 16,
    GENERIC_SPARSE_TILE_POOL = 1 << 17, // allows using ResourceMiscFlag::SPARSE_TILE_POOL (non resourceexport type specific version)
    DEPTH_RESOLVE_MIN_MAX = 1 << 18,
    STENCIL_RESOLVE_MIN_MAX = 1 << 19,
    CACHE_COHERENT_UMA = 1 << 20, // https://learn.microsoft.com/en-us/windows/win32/api/d3d12/ns-d3d12-d3d12_feature_data_architecture
    VIDEO_DECODE_H264 = 1 << 21,
    R9G9B9E5_SHAREDEXP_RENDERABLE = 1 << 22, // indicates supporting R9G9B9E5_SHAREDEXP format for rendering to
    COPY_BETWEEN_DIFFERENT_IMAGE_ASPECTS_NOT_SUPPORTED = 1 << 23, // indicates that CopyTexture src and dst ImageAspect must match

    BUFFER_DEVICE_ADDRESS = 1 << 24,
}

export enum EN_ADAPTER_TYPE {
    OTHER,
    INTEGRATED_GPU,
    DISCRETE_GPU,
    VIRTUAL_GPU,
    CPU,
}

export enum EN_BLEND {
    ZERO,
    ONE,
    SRC_COLOR,
    INV_SRC_COLOR,
    SRC_ALPHA,
    INV_SRC_ALPHA,
    DEST_ALPHA,
    INV_DEST_ALPHA,
    DEST_COLOR,
    INV_DEST_COLOR,
    SRC_ALPHA_SAT,
    BLEND_FACTOR,
    INV_BLEND_FACTOR,
    SRC1_COLOR,
    INV_SRC1_COLOR,
    SRC1_ALPHA,
    INV_SRC1_ALPHA,
}

export enum EN_BLEND_OP {
    ADD,
    SUBTRACT,
    REV_SUBTRACT,
    MIN,
    MAX,
}

export enum EN_COLOR_WRITE {
    DISABLE = 0,
    ENABLE_RED = 1 << 0,
    ENABLE_GREEN = 1 << 1,
    ENABLE_BLUE = 1 << 2,
    ENABLE_ALPHA = 1 << 3,
    ENABLE_ALL = ~0,
}

export enum EN_FILL_MODE {
    WIREFRAME,
    SOLID,
}
export enum EN_CULL_MODE {
    NONE,
    FRONT,
    BACK,
}

export enum EN_DEPTH_WRITE_MASK {
    ZERO, // Disables depth write
    ALL, // Enables depth write
}

export enum EN_STENCIL_OP {
    KEEP,
    ZERO,
    REPLACE,
    INCR_SAT,
    DECR_SAT,
    INVERT,
    INCR,
    DECR,
}

export enum EN_INPUT_CLASSIFICATION {
    PER_VERTEX_DATA,
    PER_INSTANCE_DATA,
}

export enum EN_COMPARISION_FUNC {
    NEVER,
    LESS,
    EQUAL,
    LESS_EQUAL,
    GREATER,
    NOT_EQUAL,
    GREATER_EQUAL,
    ALWAYS,
}

export enum EN_PRIMITIVE_TOPOLOGY {
    // UNDEFINED,
    TRIANGLELIST,
    TRIANGLESTRIP,
    POINTLIST,
    LINELIST,
    LINESTRIP,
    PATCHLIST,
}

export enum EN_TEXTURE_ADDRESS_MODE {
    WRAP,
    MIRROR,
    CLAMP,
    BORDER,
    MIRROR_ONCE,
}

export enum EN_FILTER {
    MIN_MAG_MIP_POINT,
    MIN_MAG_POINT_MIP_LINEAR,
    MIN_POINT_MAG_LINEAR_MIP_POINT,
    MIN_POINT_MAG_MIP_LINEAR,
    MIN_LINEAR_MAG_MIP_POINT,
    MIN_LINEAR_MAG_POINT_MIP_LINEAR,
    MIN_MAG_LINEAR_MIP_POINT,
    MIN_MAG_MIP_LINEAR,
    ANISOTROPIC,
    COMPARISON_MIN_MAG_MIP_POINT,
    COMPARISON_MIN_MAG_POINT_MIP_LINEAR,
    COMPARISON_MIN_POINT_MAG_LINEAR_MIP_POINT,
    COMPARISON_MIN_POINT_MAG_MIP_LINEAR,
    COMPARISON_MIN_LINEAR_MAG_MIP_POINT,
    COMPARISON_MIN_LINEAR_MAG_POINT_MIP_LINEAR,
    COMPARISON_MIN_MAG_LINEAR_MIP_POINT,
    COMPARISON_MIN_MAG_MIP_LINEAR,
    COMPARISON_ANISOTROPIC,
    MINIMUM_MIN_MAG_MIP_POINT,
    MINIMUM_MIN_MAG_POINT_MIP_LINEAR,
    MINIMUM_MIN_POINT_MAG_LINEAR_MIP_POINT,
    MINIMUM_MIN_POINT_MAG_MIP_LINEAR,
    MINIMUM_MIN_LINEAR_MAG_MIP_POINT,
    MINIMUM_MIN_LINEAR_MAG_POINT_MIP_LINEAR,
    MINIMUM_MIN_MAG_LINEAR_MIP_POINT,
    MINIMUM_MIN_MAG_MIP_LINEAR,
    MINIMUM_ANISOTROPIC,
    MAXIMUM_MIN_MAG_MIP_POINT,
    MAXIMUM_MIN_MAG_POINT_MIP_LINEAR,
    MAXIMUM_MIN_POINT_MAG_LINEAR_MIP_POINT,
    MAXIMUM_MIN_POINT_MAG_MIP_LINEAR,
    MAXIMUM_MIN_LINEAR_MAG_MIP_POINT,
    MAXIMUM_MIN_LINEAR_MAG_POINT_MIP_LINEAR,
    MAXIMUM_MIN_MAG_LINEAR_MIP_POINT,
    MAXIMUM_MIN_MAG_MIP_LINEAR,
    MAXIMUM_ANISOTROPIC,
}

export enum EN_SAMPLER_BORDER_COLOR {
    TRANSPARENT_BLACK,
    OPAQUE_BLACK,
    OPAQUE_WHITE,
}

export enum EN_SUBRESOURCE_TYPE {
    SRV, // shader resource view, readonly
    UAV, // unordered access view, read/write
    RTV, // render target view
    DSV, // depth stencil view
}

export enum EN_IMAGE_ASPECT {
    COLOR,
    DEPTH,
    STENCIL,
    LUMINANCE,
    CHROMINANCE,
}

export enum EN_INDEX_BUFFER_FORMAT {
    UINT16,
    UINT32,
}

export enum EN_SHADING_RATE {
    RATE_1X1, // Default/full shading rate
    RATE_1X2,
    RATE_2X1,
    RATE_2X2,
    RATE_2X4,
    RATE_4X2,
    RATE_4X4,

    RATE_INVALID,
}

export enum EN_RENDERPASS_FLAGS {
    NONE = 0,
    ALLOW_UAV_WRITES = 1 << 0,
    SUSPENDING = 1 << 1,
    RESUMING = 1 << 2,
}

type RenderTargetBlendState = {
    blendEnable: boolean;
    srcBlend: EN_BLEND;
    destBlend: EN_BLEND;
    blendOp: EN_BLEND_OP;
    srcBlendAlpha: EN_BLEND;
    destBlendAlpha: EN_BLEND;
    blendOpAlpha: EN_BLEND_OP;
    renderTargetWriteMask: EN_COLOR_WRITE;
};

export type BlendState = {
    alphaToCoverageEnable: false;

    independentBlendEnable: false;

    renderTarget: RenderTargetBlendState[];
};

// export const APPEND_ALIGNED_ELEMENT = 0;//todo

type InputElement = {
    semanticIndex: number;
    format: EN_FORMAT;
    alignedByteOffset: number;
    inputSlotClass: EN_INPUT_CLASSIFICATION;
};

export type InputLayout = {
    // static public APPEND_ALIGNED_ELEMENT =
    //     ~0; // automatically figure out AlignedByteOffset depending on Format

    elements: InputElement[];
};

export type RasterizerState = {
    fillMode: EN_FILL_MODE;

    cullMode: EN_CULL_MODE;

    depthBias: number;

    depthBiasClamp: number;

    slopeScaledDepthBias: number;

    depthClipEnable: boolean;

    multisampleEnable: boolean;

    antialiasedLineEnable: boolean;

    conservativeRasterizationEnable: boolean;

    forcedSampleCount: number;

    lineWidth: number;

    frontCounterClockwise: boolean;
};

type DepthStencilOp = {
    stencilFailOp: EN_STENCIL_OP;

    stencilDepthFailOp: EN_STENCIL_OP;

    stencilPassOp: EN_STENCIL_OP;

    stencilFunc: EN_COMPARISION_FUNC;
};

export type DepthStencilState = {
    depthEnable: boolean;

    depthWriteMask: EN_DEPTH_WRITE_MASK;

    depthFunc: EN_COMPARISION_FUNC;

    stencilEnable: boolean;

    stencilReadMask: number;

    stencilWriteMask: number;

    frontFace: DepthStencilOp;

    backFace: DepthStencilOp;

    depthBoundsTestEnable: boolean;
};

export function IsFormatSRGB(format: EN_FORMAT): boolean {
    switch (format) {
        case EN_FORMAT.R8G8B8A8_UNORM_SRGB:
        case EN_FORMAT.B8G8R8A8_UNORM_SRGB:
        case EN_FORMAT.BC1_UNORM_SRGB:
        case EN_FORMAT.BC2_UNORM_SRGB:
        case EN_FORMAT.BC3_UNORM_SRGB:
        case EN_FORMAT.BC7_UNORM_SRGB:
            return true;
        default:
            return false;
    }
}

export function IsFormatUnorm(format: EN_FORMAT): boolean {
    switch (format) {
        case EN_FORMAT.R16G16B16A16_UNORM:
        case EN_FORMAT.R10G10B10A2_UNORM:
        case EN_FORMAT.R8G8B8A8_UNORM:
        case EN_FORMAT.R8G8B8A8_UNORM_SRGB:
        case EN_FORMAT.B8G8R8A8_UNORM:
        case EN_FORMAT.B8G8R8A8_UNORM_SRGB:
        case EN_FORMAT.R16G16_UNORM:
        case EN_FORMAT.D24_UNORM_S8_UINT:
        case EN_FORMAT.R8G8_UNORM:
        case EN_FORMAT.D16_UNORM:
        case EN_FORMAT.R16_UNORM:
        case EN_FORMAT.R8_UNORM:
        case EN_FORMAT.BC1_UNORM:
        case EN_FORMAT.BC1_UNORM_SRGB:
        case EN_FORMAT.BC2_UNORM:
        case EN_FORMAT.BC2_UNORM_SRGB:
        case EN_FORMAT.BC3_UNORM:
        case EN_FORMAT.BC3_UNORM_SRGB:
        case EN_FORMAT.BC4_UNORM:
        case EN_FORMAT.BC5_UNORM:
        case EN_FORMAT.BC7_UNORM:
        case EN_FORMAT.BC7_UNORM_SRGB:
            return true;
        default:
            return false;
    }
}

export function getFormatStride(format: EN_FORMAT): number {
    switch (format) {
        case EN_FORMAT.BC1_UNORM:
        case EN_FORMAT.BC1_UNORM_SRGB:
        case EN_FORMAT.BC4_SNORM:
        case EN_FORMAT.BC4_UNORM:
            return 8;

        case EN_FORMAT.R32G32B32A32_FLOAT:
        case EN_FORMAT.R32G32B32A32_UINT:
        case EN_FORMAT.R32G32B32A32_SINT:
        case EN_FORMAT.BC2_UNORM:
        case EN_FORMAT.BC2_UNORM_SRGB:
        case EN_FORMAT.BC3_UNORM:
        case EN_FORMAT.BC3_UNORM_SRGB:
        case EN_FORMAT.BC5_SNORM:
        case EN_FORMAT.BC5_UNORM:
        case EN_FORMAT.BC6H_UF16:
        case EN_FORMAT.BC6H_SF16:
        case EN_FORMAT.BC7_UNORM:
        case EN_FORMAT.BC7_UNORM_SRGB:
            return 16;

        case EN_FORMAT.R32G32B32_FLOAT:
        case EN_FORMAT.R32G32B32_UINT:
        case EN_FORMAT.R32G32B32_SINT:
            return 12;

        case EN_FORMAT.R16G16B16A16_FLOAT:
        case EN_FORMAT.R16G16B16A16_UNORM:
        case EN_FORMAT.R16G16B16A16_UINT:
        case EN_FORMAT.R16G16B16A16_SNORM:
        case EN_FORMAT.R16G16B16A16_SINT:
            return 8;

        case EN_FORMAT.R32G32_FLOAT:
        case EN_FORMAT.R32G32_UINT:
        case EN_FORMAT.R32G32_SINT:
        case EN_FORMAT.D32_FLOAT_S8X24_UINT:
            return 8;

        case EN_FORMAT.R10G10B10A2_UNORM:
        case EN_FORMAT.R10G10B10A2_UINT:
        case EN_FORMAT.R11G11B10_FLOAT:
        case EN_FORMAT.R8G8B8A8_UNORM:
        case EN_FORMAT.R8G8B8A8_UNORM_SRGB:
        case EN_FORMAT.R8G8B8A8_UINT:
        case EN_FORMAT.R8G8B8A8_SNORM:
        case EN_FORMAT.R8G8B8A8_SINT:
        case EN_FORMAT.B8G8R8A8_UNORM:
        case EN_FORMAT.B8G8R8A8_UNORM_SRGB:
        case EN_FORMAT.R16G16_FLOAT:
        case EN_FORMAT.R16G16_UNORM:
        case EN_FORMAT.R16G16_UINT:
        case EN_FORMAT.R16G16_SNORM:
        case EN_FORMAT.R16G16_SINT:
        case EN_FORMAT.D32_FLOAT:
        case EN_FORMAT.R32_FLOAT:
        case EN_FORMAT.R32_UINT:
        case EN_FORMAT.R32_SINT:
        case EN_FORMAT.D24_UNORM_S8_UINT:
        case EN_FORMAT.R9G9B9E5_SHAREDEXP:
            return 4;

        case EN_FORMAT.R8G8_UNORM:
        case EN_FORMAT.R8G8_UINT:
        case EN_FORMAT.R8G8_SNORM:
        case EN_FORMAT.R8G8_SINT:
        case EN_FORMAT.R16_FLOAT:
        case EN_FORMAT.D16_UNORM:
        case EN_FORMAT.R16_UNORM:
        case EN_FORMAT.R16_UINT:
        case EN_FORMAT.R16_SNORM:
        case EN_FORMAT.R16_SINT:
            return 2;

        case EN_FORMAT.R8_UNORM:
        case EN_FORMAT.R8_UINT:
        case EN_FORMAT.R8_SNORM:
        case EN_FORMAT.R8_SINT:
            return 1;

        default:
            return 16;
    }
}

export function IsFormatBlockCompressed(format: EN_FORMAT): boolean {
    switch (format) {
        case EN_FORMAT.BC1_UNORM:
        case EN_FORMAT.BC1_UNORM_SRGB:
        case EN_FORMAT.BC2_UNORM:
        case EN_FORMAT.BC2_UNORM_SRGB:
        case EN_FORMAT.BC3_UNORM:
        case EN_FORMAT.BC3_UNORM_SRGB:
        case EN_FORMAT.BC4_UNORM:
        case EN_FORMAT.BC4_SNORM:
        case EN_FORMAT.BC5_UNORM:
        case EN_FORMAT.BC5_SNORM:
        case EN_FORMAT.BC6H_UF16:
        case EN_FORMAT.BC6H_SF16:
        case EN_FORMAT.BC7_UNORM:
        case EN_FORMAT.BC7_UNORM_SRGB:
            return true;
        default:
            return false;
    }
}

export function GetFormatBlockSize(format: EN_FORMAT): number {
    return IsFormatBlockCompressed(format) ? 4 : 1;
}

export function isFormatDepthSupport(format: EN_FORMAT): boolean {
    switch (format) {
        case EN_FORMAT.D16_UNORM:
        case EN_FORMAT.D32_FLOAT:
        case EN_FORMAT.D32_FLOAT_S8X24_UINT:
        case EN_FORMAT.D24_UNORM_S8_UINT:
            return true;
        default:
            return false;
    }
}

export function isFormatStencilSupport(format: EN_FORMAT): boolean {
    switch (format) {
        case EN_FORMAT.D32_FLOAT_S8X24_UINT:
        case EN_FORMAT.D24_UNORM_S8_UINT:
            return true;
        default:
            return false;
    }
}

export function GetFormatSRGB(format: EN_FORMAT): EN_FORMAT {
    switch (format) {
        case EN_FORMAT.R8G8B8A8_UNORM:
        case EN_FORMAT.R8G8B8A8_UNORM_SRGB:
            return EN_FORMAT.R8G8B8A8_UNORM_SRGB;
        case EN_FORMAT.B8G8R8A8_UNORM:
        case EN_FORMAT.B8G8R8A8_UNORM_SRGB:
            return EN_FORMAT.B8G8R8A8_UNORM_SRGB;
        case EN_FORMAT.BC1_UNORM:
        case EN_FORMAT.BC1_UNORM_SRGB:
            return EN_FORMAT.BC1_UNORM_SRGB;
        case EN_FORMAT.BC2_UNORM:
        case EN_FORMAT.BC2_UNORM_SRGB:
            return EN_FORMAT.BC2_UNORM_SRGB;
        case EN_FORMAT.BC3_UNORM:
        case EN_FORMAT.BC3_UNORM_SRGB:
            return EN_FORMAT.BC3_UNORM_SRGB;
        case EN_FORMAT.BC7_UNORM:
        case EN_FORMAT.BC7_UNORM_SRGB:
            return EN_FORMAT.BC7_UNORM_SRGB;
        default:
            return EN_FORMAT.UNKNOWN;
    }
}

export type Viewport = {
    topLeftX: number;

    topLeftY: number;

    width: number;

    height: number;

    minDepth: number;

    maxDepth: number;
};

export type Rect = {
    left: number;

    top: number;

    right: number;

    bottom: number;
};

export type SubresourceData = {
    dataPtr: any; // pointer to the beginning of the subresource data (pointer to beginning of

    // resource + subresource offset)
    rowRitch: number; // bytes between two rows of a texture (2D and 3D textures)

    slicePitch: number; // bytes between two depth slices of a texture (3D textures only)
};

export type SparseTextureProperties = {
    tileWidth: number; // width of 1 tile in texels

    tileHeight: number; // height of 1 tile in texels

    tileDepth: number; // depth of 1 tile in texels

    totalTileCount: number; // number of tiles for entire resource

    packedMipStart: number; // first mip of packed mipmap levels, these cannot be individually mapped and they cannot use a box mapping

    packedMipCount: number; // number of packed mipmap levels, these cannot be individually mapped and they cannot use a box mapping

    packedMipTileOffset: number; // offset of the tiles for packed mip data relative to the entire resource

    packedMipTileCount: number; // how many tiles are required for the packed mipmaps
};

export function convertTextureAddressMode(value: EN_TEXTURE_ADDRESS_MODE): GPUAddressMode {
    switch (value) {
        case EN_TEXTURE_ADDRESS_MODE.WRAP:
            return 'repeat';
        case EN_TEXTURE_ADDRESS_MODE.MIRROR:
            return 'mirror-repeat';
        case EN_TEXTURE_ADDRESS_MODE.CLAMP:
            return 'clamp-to-edge';
        case EN_TEXTURE_ADDRESS_MODE.BORDER:
            return 'clamp-to-edge';      // not supported in WebGPU
        case EN_TEXTURE_ADDRESS_MODE.MIRROR_ONCE:
            return 'mirror-repeat';      // not supported in WebGPU
        default:
            return 'clamp-to-edge';
    }
}

export function convertFillMode(fillMode: EN_FILL_MODE): GPUPrimitiveTopology {
    switch (fillMode) {
        case EN_FILL_MODE.SOLID:
            return 'triangle-list';
        case EN_FILL_MODE.WIREFRAME:
            return 'line-list';
        default:
            return 'triangle-list';
    }
}

export function convertCullMode(cullMode: EN_CULL_MODE): GPUCullMode {
    switch (cullMode) {
        case EN_CULL_MODE.BACK:
            return 'back';
        case EN_CULL_MODE.FRONT:
            return 'front';
        case EN_CULL_MODE.NONE:
            return 'none';
        default:
            return 'none';
    }
}

export function convertStencilOp(value: EN_STENCIL_OP): GPUStencilOperation {
    switch (value) {
        case EN_STENCIL_OP.KEEP:
            return 'keep';
        case EN_STENCIL_OP.ZERO:
            return 'zero';
        case EN_STENCIL_OP.REPLACE:
            return 'replace';
        case EN_STENCIL_OP.INCR_SAT:
            return 'increment-clamp';
        case EN_STENCIL_OP.DECR_SAT:
            return 'decrement-clamp';
        case EN_STENCIL_OP.INVERT:
            return 'invert';
        case EN_STENCIL_OP.INCR:
            return 'increment-wrap';
        case EN_STENCIL_OP.DECR:
            return 'decrement-wrap';
        default:
            return 'keep';
    }
}

export function convertTopology(topology: EN_PRIMITIVE_TOPOLOGY): GPUPrimitiveTopology {
    switch (topology) {
        case EN_PRIMITIVE_TOPOLOGY.POINTLIST:
            return 'point-list';
        case EN_PRIMITIVE_TOPOLOGY.LINELIST:
            return 'line-list';
        case EN_PRIMITIVE_TOPOLOGY.LINESTRIP:
            return 'line-strip';
        case EN_PRIMITIVE_TOPOLOGY.TRIANGLESTRIP:
            return 'triangle-strip';
        case EN_PRIMITIVE_TOPOLOGY.TRIANGLELIST:
            return 'triangle-list';
        case EN_PRIMITIVE_TOPOLOGY.PATCHLIST:
            console.warn('Patch list not supported, fallback to triangle-list');
            return 'triangle-list';
        default:
            return 'triangle-list';
    }
}

export function convertComparisonFunc(value: EN_COMPARISION_FUNC): GPUCompareFunction {
    switch (value) {
        case EN_COMPARISION_FUNC.NEVER:
            return 'never';
        case EN_COMPARISION_FUNC.LESS:
            return 'less';
        case EN_COMPARISION_FUNC.EQUAL:
            return 'equal';
        case EN_COMPARISION_FUNC.LESS_EQUAL:
            return 'less-equal';
        case EN_COMPARISION_FUNC.GREATER:
            return 'greater';
        case EN_COMPARISION_FUNC.NOT_EQUAL:
            return 'not-equal';
        case EN_COMPARISION_FUNC.GREATER_EQUAL:
            return 'greater-equal';
        case EN_COMPARISION_FUNC.ALWAYS:
            return 'always';
        default:
            return 'never';
    }
}

export function convertFormatToWGPU(value: EN_FORMAT): GPUTextureFormat {
    switch (value) {
        case EN_FORMAT.R32G32B32A32_FLOAT: return 'rgba32float';
        case EN_FORMAT.R32G32B32A32_UINT: return 'rgba32uint';
        case EN_FORMAT.R32G32B32A32_SINT: return 'rgba32sint';
        case EN_FORMAT.R16G16B16A16_FLOAT: return 'rgba16float';
        case EN_FORMAT.R16G16B16A16_UNORM: return 'rgba16unorm';
        case EN_FORMAT.R16G16B16A16_UINT: return 'rgba16uint';
        case EN_FORMAT.R16G16B16A16_SNORM: return 'rgba16snorm';
        case EN_FORMAT.R16G16B16A16_SINT: return 'rgba16sint';
        case EN_FORMAT.R32G32_FLOAT: return 'rg32float';
        case EN_FORMAT.R32G32_UINT: return 'rg32uint';
        case EN_FORMAT.R32G32_SINT: return 'rg32sint';
        case EN_FORMAT.D32_FLOAT_S8X24_UINT: return 'depth32float-stencil8';
        case EN_FORMAT.D32_FLOAT: return 'depth32float';
        case EN_FORMAT.D24_UNORM: return 'depth24plus';
        case EN_FORMAT.D24_UNORM_S8_UINT: return 'depth24plus-stencil8';
        case EN_FORMAT.D16_UNORM: return 'depth16unorm';
        case EN_FORMAT.R10G10B10A2_UNORM: return 'rgb10a2unorm';
        case EN_FORMAT.R10G10B10A2_UINT: return 'rgb10a2uint';
        case EN_FORMAT.R11G11B10_FLOAT: return 'rg11b10ufloat';
        case EN_FORMAT.R9G9B9E5_SHAREDEXP: return 'rgb9e5ufloat';
        case EN_FORMAT.R8G8B8A8_UNORM: return 'rgba8unorm';
        case EN_FORMAT.R8G8B8A8_UNORM_SRGB: return 'rgba8unorm-srgb';
        case EN_FORMAT.R8G8B8A8_UINT: return 'rgba8uint';
        case EN_FORMAT.R8G8B8A8_SNORM: return 'rgba8snorm';
        case EN_FORMAT.R8G8B8A8_SINT: return 'rgba8sint';
        case EN_FORMAT.R16G16_FLOAT: return 'rg16float';
        case EN_FORMAT.R16G16_UNORM: return 'rg16unorm';
        case EN_FORMAT.R16G16_UINT: return 'rg16uint';
        case EN_FORMAT.R16G16_SNORM: return 'rg16snorm';
        case EN_FORMAT.R16G16_SINT: return 'rg16sint';
        case EN_FORMAT.R32_FLOAT: return 'r32float';
        case EN_FORMAT.R32_UINT: return 'r32uint';
        case EN_FORMAT.R32_SINT: return 'r32sint';
        case EN_FORMAT.R8G8_UNORM: return 'rg8unorm';
        case EN_FORMAT.R8G8_UINT: return 'rg8uint';
        case EN_FORMAT.R8G8_SNORM: return 'rg8snorm';
        case EN_FORMAT.R8G8_SINT: return 'rg8sint';
        case EN_FORMAT.R16_FLOAT: return 'r16float';
        case EN_FORMAT.R16_UNORM: return 'r16unorm';
        case EN_FORMAT.R16_UINT: return 'r16uint';
        case EN_FORMAT.R16_SNORM: return 'r16snorm';
        case EN_FORMAT.R16_SINT: return 'r16sint';
        case EN_FORMAT.R8_UNORM: return 'r8unorm';
        case EN_FORMAT.R8_UINT: return 'r8uint';
        case EN_FORMAT.R8_SNORM: return 'r8snorm';
        case EN_FORMAT.R8_SINT: return 'r8sint';
        case EN_FORMAT.BC1_UNORM: return 'bc1-rgba-unorm';
        case EN_FORMAT.BC1_UNORM_SRGB: return 'bc1-rgba-unorm-srgb';
        case EN_FORMAT.BC2_UNORM: return 'bc2-rgba-unorm';
        case EN_FORMAT.BC2_UNORM_SRGB: return 'bc2-rgba-unorm-srgb';
        case EN_FORMAT.BC3_UNORM: return 'bc3-rgba-unorm';
        case EN_FORMAT.BC3_UNORM_SRGB: return 'bc3-rgba-unorm-srgb';
        case EN_FORMAT.BC4_UNORM: return 'bc4-r-unorm';
        case EN_FORMAT.BC4_SNORM: return 'bc4-r-snorm';
        case EN_FORMAT.BC5_UNORM: return 'bc5-rg-unorm';
        case EN_FORMAT.BC5_SNORM: return 'bc5-rg-snorm';
        case EN_FORMAT.BC6H_UF16: return 'bc6h-rgb-ufloat';
        case EN_FORMAT.BC6H_SF16: return 'bc6h-rgb-float';
        case EN_FORMAT.BC7_UNORM: return 'bc7-rgba-unorm';
        case EN_FORMAT.BC7_UNORM_SRGB: return 'bc7-rgba-unorm-srgb';
        case EN_FORMAT.B8G8R8A8_UNORM: return 'bgra8unorm';
        case EN_FORMAT.B8G8R8A8_UNORM_SRGB: return 'bgra8unorm-srgb';
        case EN_FORMAT.UNKNOWN:
        case EN_FORMAT.NV12:
        case EN_FORMAT.R32G32B32_FLOAT:
        case EN_FORMAT.R32G32B32_UINT:
        case EN_FORMAT.R32G32B32_SINT:
        default: {
            console.error(`not supported format:${value}`);
            return undefined as any;
        }
    }
}

export function convertVertexFormat(value: EN_FORMAT): GPUVertexFormat {
    switch (value) {
        case EN_FORMAT.R32G32B32A32_FLOAT:
            return 'float32x4';
        case EN_FORMAT.R32G32B32_FLOAT:
            return 'float32x3';
        case EN_FORMAT.R32G32_FLOAT:
            return 'float32x2';
        case EN_FORMAT.R32_FLOAT:
            return 'float32';
        case EN_FORMAT.R16G16B16A16_FLOAT:
            return 'float16x4';
        case EN_FORMAT.R16G16_FLOAT:
            return 'float16x2';
        case EN_FORMAT.R16_FLOAT:
            return 'float16';

        case EN_FORMAT.R32G32B32A32_UINT:
            return 'uint32x4';
        case EN_FORMAT.R32G32B32_UINT:
            return 'uint32x3';
        case EN_FORMAT.R32G32_UINT:
            return 'uint32x2';
        case EN_FORMAT.R32_UINT:
            return 'uint32';
        case EN_FORMAT.R16G16B16A16_UINT:
            return 'uint16x4';
        case EN_FORMAT.R16G16_UINT:
            return 'uint16x2';
        case EN_FORMAT.R16_UINT:
            return 'uint16';
        case EN_FORMAT.R8G8B8A8_UINT:
            return 'uint8x4';
        case EN_FORMAT.R8G8_UINT:
            return 'uint8x2';
        case EN_FORMAT.R8_UINT:
            return 'uint8';

        case EN_FORMAT.R32G32B32A32_SINT:
            return 'sint32x4';
        case EN_FORMAT.R32G32B32_SINT:
            return 'sint32x3';
        case EN_FORMAT.R32G32_SINT:
            return 'sint32x2';
        case EN_FORMAT.R32_SINT:
            return 'sint32';
        case EN_FORMAT.R16G16B16A16_SINT:
            return 'sint16x4';
        case EN_FORMAT.R16G16_SINT:
            return 'sint16x2';
        case EN_FORMAT.R16_SINT:
            return 'sint16';
        case EN_FORMAT.R8G8B8A8_SINT:
            return 'sint8x4';
        case EN_FORMAT.R8G8_SINT:
            return 'sint8x2';
        case EN_FORMAT.R8_SINT:
            return 'sint8';

        case EN_FORMAT.R16G16B16A16_UNORM:
            return 'unorm16x4';
        case EN_FORMAT.R16G16_UNORM:
            return 'unorm16x2';
        case EN_FORMAT.R16_UNORM:
            return 'unorm16';
        case EN_FORMAT.R8G8B8A8_UNORM:
            return 'unorm8x4';
        case EN_FORMAT.R8G8_UNORM:
            return 'unorm8x2';
        case EN_FORMAT.R8_UNORM:
            return 'unorm8';

        case EN_FORMAT.R16G16B16A16_SNORM:
            return 'snorm16x4';
        case EN_FORMAT.R16G16_SNORM:
            return 'snorm16x2';
        case EN_FORMAT.R16_SNORM:
            return 'snorm16';
        case EN_FORMAT.R8G8B8A8_SNORM:
            return 'snorm8x4';
        case EN_FORMAT.R8G8_SNORM:
            return 'snorm8x2';
        case EN_FORMAT.R8_SNORM:
            return 'snorm8';

        case EN_FORMAT.R10G10B10A2_UNORM:
            return 'unorm10-10-10-2';
        case EN_FORMAT.R10G10B10A2_UINT: // not supported
        // return 'uint10x10x10x2';
        default:
            console.error(`Unsupported vertex format: ${value}, using float32x4 as fallback`);
            return 'float32x4';
    }
}

export function convertFormatFromWGPU(value: GPUTextureFormat): EN_FORMAT {
    switch (value) {
        case 'rgba32float':
            return EN_FORMAT.R32G32B32A32_FLOAT;
        case 'rgba32uint':
            return EN_FORMAT.R32G32B32A32_UINT;
        case 'rgba32sint':
            return EN_FORMAT.R32G32B32A32_SINT;
        case 'rgba16float':
            return EN_FORMAT.R16G16B16A16_FLOAT;
        case 'rgba16unorm':
            return EN_FORMAT.R16G16B16A16_UNORM;
        case 'rgba16uint':
            return EN_FORMAT.R16G16B16A16_UINT;
        case 'rgba16snorm':
            return EN_FORMAT.R16G16B16A16_SNORM;
        case 'rgba16sint':
            return EN_FORMAT.R16G16B16A16_SINT;
        case 'rg32float':
            return EN_FORMAT.R32G32_FLOAT;
        case 'rg32uint':
            return EN_FORMAT.R32G32_UINT;
        case 'rg32sint':
            return EN_FORMAT.R32G32_SINT;
        case 'depth32float-stencil8':
            return EN_FORMAT.D32_FLOAT_S8X24_UINT;
        case 'depth32float':
            return EN_FORMAT.D32_FLOAT;
        case 'depth24plus':
            return EN_FORMAT.D24_UNORM;
        case 'depth24plus-stencil8':
            return EN_FORMAT.D24_UNORM_S8_UINT;
        case 'depth16unorm':
            return EN_FORMAT.D16_UNORM;
        case 'rgb10a2unorm':
            return EN_FORMAT.R10G10B10A2_UNORM;
        case 'rgb10a2uint':
            return EN_FORMAT.R10G10B10A2_UINT;
        case 'rg11b10ufloat':
            return EN_FORMAT.R11G11B10_FLOAT;
        case 'rgb9e5ufloat':
            return EN_FORMAT.R9G9B9E5_SHAREDEXP;
        case 'rgba8unorm':
            return EN_FORMAT.R8G8B8A8_UNORM;
        case 'rgba8unorm-srgb':
            return EN_FORMAT.R8G8B8A8_UNORM_SRGB;
        case 'rgba8uint':
            return EN_FORMAT.R8G8B8A8_UINT;
        case 'rgba8snorm':
            return EN_FORMAT.R8G8B8A8_SNORM;
        case 'rgba8sint':
            return EN_FORMAT.R8G8B8A8_SINT;
        case 'rg16float':
            return EN_FORMAT.R16G16_FLOAT;
        case 'rg16unorm':
            return EN_FORMAT.R16G16_UNORM;
        case 'rg16uint':
            return EN_FORMAT.R16G16_UINT;
        case 'rg16snorm':
            return EN_FORMAT.R16G16_SNORM;
        case 'rg16sint':
            return EN_FORMAT.R16G16_SINT;
        case 'r32float':
            return EN_FORMAT.R32_FLOAT;
        case 'r32uint':
            return EN_FORMAT.R32_UINT;
        case 'r32sint':
            return EN_FORMAT.R32_SINT;
        case 'rg8unorm':
            return EN_FORMAT.R8G8_UNORM;
        case 'rg8uint':
            return EN_FORMAT.R8G8_UINT;
        case 'rg8snorm':
            return EN_FORMAT.R8G8_SNORM;
        case 'rg8sint':
            return EN_FORMAT.R8G8_SINT;
        case 'r16float':
            return EN_FORMAT.R16_FLOAT;
        case 'r16unorm':
            return EN_FORMAT.R16_UNORM;
        case 'r16uint':
            return EN_FORMAT.R16_UINT;
        case 'r16snorm':
            return EN_FORMAT.R16_SNORM;
        case 'r16sint':
            return EN_FORMAT.R16_SINT;
        case 'r8unorm':
            return EN_FORMAT.R8_UNORM;
        case 'r8uint':
            return EN_FORMAT.R8_UINT;
        case 'r8snorm':
            return EN_FORMAT.R8_SNORM;
        case 'r8sint':
            return EN_FORMAT.R8_SINT;
        case 'bc1-rgba-unorm':
            return EN_FORMAT.BC1_UNORM;
        case 'bc1-rgba-unorm-srgb':
            return EN_FORMAT.BC1_UNORM_SRGB;
        case 'bc2-rgba-unorm':
            return EN_FORMAT.BC2_UNORM;
        case 'bc2-rgba-unorm-srgb':
            return EN_FORMAT.BC2_UNORM_SRGB;
        case 'bc3-rgba-unorm':
            return EN_FORMAT.BC3_UNORM;
        case 'bc3-rgba-unorm-srgb':
            return EN_FORMAT.BC3_UNORM_SRGB;
        case 'bc4-r-unorm':
            return EN_FORMAT.BC4_UNORM;
        case 'bc4-r-snorm':
            return EN_FORMAT.BC4_SNORM;
        case 'bc5-rg-unorm':
            return EN_FORMAT.BC5_UNORM;
        case 'bc5-rg-snorm':
            return EN_FORMAT.BC5_SNORM;
        case 'bc6h-rgb-ufloat':
            return EN_FORMAT.BC6H_UF16;
        case 'bc6h-rgb-float':
            return EN_FORMAT.BC6H_SF16;
        case 'bc7-rgba-unorm':
            return EN_FORMAT.BC7_UNORM;
        case 'bc7-rgba-unorm-srgb':
            return EN_FORMAT.BC7_UNORM_SRGB;
        case 'bgra8unorm':
            return EN_FORMAT.B8G8R8A8_UNORM;
        case 'bgra8unorm-srgb':
            return EN_FORMAT.B8G8R8A8_UNORM_SRGB;
        default:
            return EN_FORMAT.UNKNOWN;
    }
}

export function convertBlend(value: EN_BLEND): GPUBlendFactor {
    switch (value) {
        case EN_BLEND.ZERO:
            return 'zero';
        case EN_BLEND.ONE:
            return 'one';
        case EN_BLEND.SRC_COLOR:
            return 'src';
        case EN_BLEND.INV_SRC_COLOR:
            return 'one-minus-src';
        case EN_BLEND.SRC_ALPHA:
            return 'src-alpha';
        case EN_BLEND.INV_SRC_ALPHA:
            return 'one-minus-src-alpha';
        case EN_BLEND.DEST_ALPHA:
            return 'dst-alpha';
        case EN_BLEND.INV_DEST_ALPHA:
            return 'one-minus-dst-alpha';
        case EN_BLEND.DEST_COLOR:
            return 'dst';
        case EN_BLEND.INV_DEST_COLOR:
            return 'one-minus-dst';
        case EN_BLEND.SRC_ALPHA_SAT:
            return 'src-alpha-saturated';
        case EN_BLEND.BLEND_FACTOR:
            return 'constant';
        case EN_BLEND.INV_BLEND_FACTOR:
            return 'one-minus-constant';
        case EN_BLEND.SRC1_COLOR:
            return 'src1';
        case EN_BLEND.INV_SRC1_COLOR:
            return 'one-minus-src1';
        case EN_BLEND.SRC1_ALPHA:
            return 'src1-alpha';
        case EN_BLEND.INV_SRC1_ALPHA:
            return 'one-minus-src1-alpha';
        default:
            return 'zero';
    }
}

export function convertBlendOp(value: EN_BLEND_OP): GPUBlendOperation {
    switch (value) {
        case EN_BLEND_OP.ADD:
            return 'add';
        case EN_BLEND_OP.SUBTRACT:
            return 'subtract';
        case EN_BLEND_OP.REV_SUBTRACT:
            return 'reverse-subtract';
        case EN_BLEND_OP.MIN:
            return 'min';
        case EN_BLEND_OP.MAX:
            return 'max';
        default:
            return 'add';
    }
}

// function ConvertImageType(TextureDesc:: Type value): GPUTextureDimension {
//     switch (value) {
//         case TextureDesc:: Type:: TEXTURE_1D: return wgpu:: TextureDimension:: e1D;
//         case TextureDesc:: Type:: TEXTURE_2D: return wgpu:: TextureDimension:: e2D;
//         case TextureDesc:: Type:: TEXTURE_3D: return wgpu:: TextureDimension:: e3D;
//         default: {
//             Logger:: Warn("not supported image type");
//             return wgpu:: TextureDimension:: e2D;
//         }
//     }
// }

// function ConvertImageLayout(ResourceState value): GPUTextureUsage {
//     switch (value) {
//         case ResourceState:: UNDEFINED: return wgpu:: TextureUsage:: None;
//         case ResourceState:: RENDERTARGET: return wgpu:: TextureUsage:: RenderAttachment;
//         case ResourceState:: DEPTHSTENCIL: return wgpu:: TextureUsage:: RenderAttachment;
//         case ResourceState:: DEPTHSTENCIL_READONLY: return wgpu:: TextureUsage:: TextureBinding;
//         case ResourceState:: SHADER_RESOURCE:
//         case ResourceState:: SHADER_RESOURCE_COMPUTE: return wgpu:: TextureUsage:: TextureBinding;
//         case ResourceState:: UNORDERED_ACCESS: return wgpu:: TextureUsage:: StorageBinding;
//         case ResourceState:: COPY_SRC: return wgpu:: TextureUsage:: CopySrc;
//         case ResourceState:: COPY_DST: return wgpu:: TextureUsage:: CopyDst;
//         case ResourceState:: SHADING_RATE_SOURCE: return wgpu:: TextureUsage:: RenderAttachment;
//         case ResourceState:: VIDEO_DECODE_SRC:
//         case ResourceState:: VIDEO_DECODE_DST: return wgpu:: TextureUsage:: CopySrc | wgpu:: TextureUsage:: CopyDst;
//         default: return wgpu:: TextureUsage:: None;
//     }
// }

// function ConvertImageAspect(ImageAspect value): GPUTextureAspect {
//     switch (value) {
//         default:
//         case ImageAspect:: COLOR: return wgpu:: TextureAspect:: All;
//         case ImageAspect:: DEPTH: return wgpu:: TextureAspect:: DepthOnly;
//         case ImageAspect:: STENCIL: return wgpu:: TextureAspect:: StencilOnly;
//         case ImageAspect:: LUMINANCE: return wgpu:: TextureAspect:: All;
//         case ImageAspect:: CHROMINANCE: return wgpu:: TextureAspect:: All;
//     }
// }

// function ConvertResourceState(ResourceState value): GPUBufferUsage {
//     wgpu::BufferUsage flags = wgpu:: BufferUsage:: None;

//     if (HasFlag(value, ResourceState:: SHADER_RESOURCE)) {
//         flags |= wgpu:: BufferUsage:: Uniform;
//     }
//     if (HasFlag(value, ResourceState:: SHADER_RESOURCE_COMPUTE)) {
//         flags |= wgpu:: BufferUsage:: Storage;
//     }
//     if (HasFlag(value, ResourceState:: UNORDERED_ACCESS)) {
//         flags |= wgpu:: BufferUsage:: Storage;
//     }
//     if (HasFlag(value, ResourceState:: COPY_SRC)) {
//         flags |= wgpu:: BufferUsage:: CopySrc;
//     }
//     if (HasFlag(value, ResourceState:: COPY_DST)) {
//         flags |= wgpu:: BufferUsage:: CopyDst;
//     }
//     if (HasFlag(value, ResourceState:: VERTEX_BUFFER)) {
//         flags |= wgpu:: BufferUsage:: Vertex;
//     }
//     if (HasFlag(value, ResourceState:: INDEX_BUFFER)) {
//         flags |= wgpu:: BufferUsage:: Index;
//     }
//     if (HasFlag(value, ResourceState:: CONSTANT_BUFFER)) {
//         flags |= wgpu:: BufferUsage:: Uniform;
//     }
//     if (HasFlag(value, ResourceState:: INDIRECT_ARGUMENT)) {
//         flags |= wgpu:: BufferUsage:: Indirect;
//     }

//     return flags;
// }

// function GetViewType(const TextureDesc& desc, uint32_t sliceCount): GPUTextureViewDimension {
//     const viewType: GPUTextureViewDimension = '2d';

//     if (desc.type == TextureDesc:: Type::TEXTURE_1D)
//     {
//         if (desc.array_size > 1) {
//             assert(0 && "not supported");
//         }
//         else {
//             viewType = wgpu:: TextureViewDimension:: e1D;
//         }
//     }
//         else if (desc.type == TextureDesc:: Type::TEXTURE_2D)
//     {
//         if (desc.array_size > 1) {
//             if (HasFlag(desc.misc_flags, ResourceMiscFlag:: TEXTURECUBE)) {
//                 if (desc.array_size > 6 && sliceCount > 6) {
//                     viewType = wgpu:: TextureViewDimension:: CubeArray;
//                 }
//                 else {
//                     viewType = wgpu:: TextureViewDimension:: Cube;
//                 }
//             }
//             else {
//                 viewType = wgpu:: TextureViewDimension:: e2DArray;
//             }
//         }
//         else {
//             viewType = wgpu:: TextureViewDimension:: e2D;
//         }
//     }
//         else if (desc.type == TextureDesc:: Type::TEXTURE_3D)
//     {
//         viewType = wgpu:: TextureViewDimension:: e3D;
//     }

//     // if (view_desc.viewType == VK_IMAGE_VIEW_TYPE_CUBE || view_desc.viewType == VK_IMAGE_VIEW_TYPE_CUBE_ARRAY)
//     //{
//     //     view_desc.viewType = VK_IMAGE_VIEW_TYPE_2D_ARRAY;
//     // }

//     return viewType;
// }

export function convertLoadOp(loadOp: EN_LOAD_OP): GPULoadOp {
    switch (loadOp) {
        default:
        case EN_LOAD_OP.LOAD: return 'load';
        case EN_LOAD_OP.CLEAR: return 'clear';
    }
}

export function convertStoreOp(storeOp: EN_STORE_OP): GPUStoreOp {
    switch (storeOp) {
        default:
        case EN_STORE_OP.STORE: return 'store';
        case EN_STORE_OP.DONTCARE: return 'discard';
    }
}

export function alignTo(value: number, alignment: number) {
    return ((value + alignment - 1) / alignment) * alignment;
}

// todo: requiredAlignment default to be 16?
export function getMipCount(
    width: number, height: number, depth = 1, minDimension = 1, requiredAlignment = 1) {
    let mips = 1;
    while (width > minDimension || height > minDimension || depth > minDimension) {
        width = Math.max(minDimension, width >> 1);
        height = Math.max(minDimension, height >> 1);
        depth = Math.max(minDimension, depth >> 1);
        if (
            alignTo(width, requiredAlignment) != width || alignTo(height, requiredAlignment) != height
            || alignTo(depth, requiredAlignment) != depth) {
            break;
        }
        mips++;
    }
    return mips;
}

export function hasFlag(usage: number, flag: number) {
    return (usage & flag) === flag;
}
