import { EN_RESOURCE_STATE } from './graphics';
import { WGPUTexture } from './resources';

export enum EN_RENDERTARGET_TYPE {
    RENDERTARGET,
    DEPTH_STENCIL,
    RESOLVE, // resolve render target (color)
    RESOLVE_DEPTH,
    // SHADING_RATE_SOURCE,
}

export enum EN_LOAD_OP {
    LOAD,
    CLEAR,
}

export enum EN_STORE_OP {
    STORE,
    DONTCARE,
}

export enum EN_DEPTH_RESOLVE_MODE {
    MIN,
    MAX,
}

type RenderTargetParmas = {
    resource: WGPUTexture,
    load_op?: EN_LOAD_OP,
    store_op?: EN_STORE_OP,
    layout_before?: EN_RESOURCE_STATE,
    layout_after?: EN_RESOURCE_STATE,
    subresource_RTV?: number
};

type DepthStencilTargetParmas = {
    resource: WGPUTexture,
    load_op?: EN_LOAD_OP,
    store_op?: EN_STORE_OP,
    layout_before?: EN_RESOURCE_STATE,
    layout?: EN_RESOURCE_STATE,
    layout_after?: EN_RESOURCE_STATE,
    subresource_DSV?: number
};

export class RenderPassImage {
    type = EN_RENDERTARGET_TYPE.RENDERTARGET;

    loadop = EN_LOAD_OP.LOAD;

    texture: WGPUTexture;

    subresource = -1;

    storeop = EN_STORE_OP.STORE;

    layoutBefore = EN_RESOURCE_STATE.UNDEFINED; // layout before the render pass

    layout = EN_RESOURCE_STATE.UNDEFINED; // layout within the render pass

    layoutAfter = EN_RESOURCE_STATE.UNDEFINED; // layout after the render pass

    depthResolveMode = EN_DEPTH_RESOLVE_MODE.MIN;

    public static renderTarget({
        resource,
        load_op = EN_LOAD_OP.LOAD,
        store_op = EN_STORE_OP.STORE,
        layout_before = EN_RESOURCE_STATE.SHADER_RESOURCE,
        layout_after = EN_RESOURCE_STATE.SHADER_RESOURCE,
        subresource_RTV = -1 }: RenderTargetParmas
    ): RenderPassImage {
        const image = new RenderPassImage();
        image.type = EN_RENDERTARGET_TYPE.RENDERTARGET;
        image.texture = resource;
        image.loadop = load_op;
        image.storeop = store_op;
        image.layoutBefore = layout_before;
        image.layout = EN_RESOURCE_STATE.RENDERTARGET;
        image.layoutAfter = layout_after;
        image.subresource = subresource_RTV;
        return image;
    }

    public static depthStencil({
        resource,
        load_op = EN_LOAD_OP.LOAD,
        store_op = EN_STORE_OP.STORE,
        layout_before = EN_RESOURCE_STATE.DEPTHSTENCIL,
        layout = EN_RESOURCE_STATE.DEPTHSTENCIL,
        layout_after = EN_RESOURCE_STATE.DEPTHSTENCIL,
        subresource_DSV = -1 }: DepthStencilTargetParmas
    ): RenderPassImage {
        const image = new RenderPassImage();
        image.type = EN_RENDERTARGET_TYPE.DEPTH_STENCIL;
        image.texture = resource;
        image.loadop = load_op;
        image.storeop = store_op;
        image.layoutBefore = layout_before;
        image.layout = layout;
        image.layoutAfter = layout_after;
        image.subresource = subresource_DSV;
        return image;
    }

    // public static shadingRateSource(
    //     resource: Texture,
    //     layout_before = EN_RESOURCE_STATE.SHADING_RATE_SOURCE,
    //     layout_after = EN_RESOURCE_STATE.SHADING_RATE_SOURCE,
    // ): RenderPassImage {
    //     const image = new RenderPassImage();
    //     image.type = EN_RENDERTARGET_TYPE.SHADING_RATE_SOURCE;
    //     image.texture = resource;
    //     image.layoutBefore = layout_before;
    //     image.layout = EN_RESOURCE_STATE.SHADING_RATE_SOURCE;
    //     image.layoutAfter = layout_after;
    //     return image;
    // }
}
