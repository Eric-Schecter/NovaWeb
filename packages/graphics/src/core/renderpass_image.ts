import { EN_RESOURCE_STATE } from './graphics';
import { WGPUTexture } from './resources';

export enum EN_RENDERTARGET_TYPE {
    RENDERTARGET,
    DEPTH_STENCIL,
    RESOLVE, // resolve render target (color)
    RESOLVE_DEPTH,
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
    resolveTarget?: WGPUTexture,
    load_op?: EN_LOAD_OP,
    store_op?: EN_STORE_OP,
    layout_before?: EN_RESOURCE_STATE,
    layout_after?: EN_RESOURCE_STATE,
    subresource_RTV?: number
};

type DepthStencilTargetParmas = {
    resource: WGPUTexture,
    resolveTarget?: WGPUTexture,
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

    resolveTarget?: WGPUTexture;

    subresource = 0;

    storeop = EN_STORE_OP.STORE;

    layoutBefore = EN_RESOURCE_STATE.UNDEFINED; // layout before the render pass

    layout = EN_RESOURCE_STATE.UNDEFINED; // layout within the render pass

    layoutAfter = EN_RESOURCE_STATE.UNDEFINED; // layout after the render pass

    depthResolveMode = EN_DEPTH_RESOLVE_MODE.MIN;

    public static renderTarget({
        resource,
        resolveTarget = undefined,
        load_op = EN_LOAD_OP.LOAD,
        store_op = EN_STORE_OP.STORE,
        layout_before = EN_RESOURCE_STATE.SHADER_RESOURCE,
        layout_after = EN_RESOURCE_STATE.SHADER_RESOURCE,
        subresource_RTV = 0 }: RenderTargetParmas
    ): RenderPassImage {
        const image = new RenderPassImage();
        image.type = EN_RENDERTARGET_TYPE.RENDERTARGET;
        image.texture = resource;
        image.resolveTarget = resolveTarget;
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
        subresource_DSV = 0 }: DepthStencilTargetParmas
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
}
