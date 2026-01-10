import { Accessor, Texture, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4, vec2, vec3, vec4 } from 'gl-matrix';
import {
    EN_BIND_FLAG, EN_FORMAT, EN_RESOURCE_MISC_FLAG, EN_RESOURCE_STATE, EN_TEX_TYPE, EN_USAGE, getFormatStride,
    GPUBufferDesc, GraphicsDevice, SubresourceData, TextureDesc, WGPUBuffer, WGPUTexture
} from "@eric-schecter/graphics";

export type ModelResources = {
    matrix?: mat4,
    diffuseTexture?: WGPUTexture;
    normalTexture?: WGPUTexture;
    occlusionTexture?: WGPUTexture;
    emissiveTexture?: WGPUTexture;
    metallicRoughnessTexture?: WGPUTexture;
    vertexBuffers: WGPUBuffer[];
    indexBuffer?: WGPUBuffer;
}

export class ModelLoader {
    public constructor(private _graphicsDevice: GraphicsDevice) { }

    public async load(url: string): Promise<ModelResources> {
        const res: ModelResources = {
            vertexBuffers: []
        };

        const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
        const document = await io.read(url);
        const rootNode = document.getRoot();
        res.matrix = rootNode.listNodes()[0].getMatrix();

        const materials = rootNode.listMaterials();
        if (materials.length > 0) {
            // todo: one material for now
            const [material] = materials;
            res.diffuseTexture = await this._createTexture(material.getBaseColorTexture());
            res.normalTexture = await this._createTexture(material.getNormalTexture(), false);
            res.occlusionTexture = await this._createTexture(material.getOcclusionTexture(), false);
            res.emissiveTexture = await this._createTexture(material.getEmissiveTexture());
            res.metallicRoughnessTexture = await this._createTexture(material.getMetallicRoughnessTexture(), false);

            const baseColor = material.getBaseColorFactor();
            const metallic = material.getMetallicFactor();
            const roughness = material.getRoughnessFactor();
            console.log(baseColor, roughness, metallic);

            const specGlossExtension = material.getExtension('KHR_materials_pbrSpecularGlossiness');
            if (specGlossExtension) {
                console.log('  This material uses the Specular/Glossiness workflow.');
                // const diffuseFactor = specGlossExtension.getDiffuseFactor();
                // const specularFactor = specGlossExtension.getSpecularFactor();
                // console.log('  Diffuse Factor:', diffuseFactor);
                // console.log('  Specular Factor:', specularFactor);
            }
        }

        rootNode.listMeshes().forEach(mesh => {
            mesh.listPrimitives().forEach(primitive => {
                const position = primitive.getAttribute('POSITION');
                if (!position) {
                    console.warn('No POSITION attribute found in primitive', primitive);
                    return;
                }
                const indices = primitive.getIndices();
                if (!indices) {
                    console.warn('No INDICES attribute found in primitive', primitive);
                    return;
                }

                res.vertexBuffers.push(this._createVertexBuffer(new Float32Array(position.getArray()!)));

                const normal = primitive.getAttribute('NORMAL');
                if (normal) {
                    res.vertexBuffers.push(this._createVertexBuffer(new Float32Array(normal.getArray()!)));
                }
                const uv0 = primitive.getAttribute('TEXCOORD_0');
                if (uv0) {
                    res.vertexBuffers.push(this._createVertexBuffer(new Float32Array(uv0.getArray()!)));
                }
                const tangent = primitive.getAttribute('TANGENT');
                if (tangent) {
                    res.vertexBuffers.push(this._createVertexBuffer(new Float32Array(tangent.getArray()!)));
                } else {
                    const tangentData = this._generateTangentData(
                        this._accessorToVec3Array(position),
                        this._accessorToVec3Array(normal),
                        this._accessorToVec2Array(uv0),
                        this._accessorToIndexArray(indices));

                    res.vertexBuffers.push(this._createVertexBuffer(this._vec4ArrayToFloat32Array(tangentData)));
                }
                res.indexBuffer = this._createIndexBuffer(indices);
            });
        });

        return res;
    }

    private async _createTexture(texture: Texture | null, isSRGB = true) {
        if (!texture) {
            return;
        }
        const size = texture.getSize();
        if (!size) {
            throw new Error('get image size failed');
        }
        const [width, height] = size;
        const desc: TextureDesc = {
            type: EN_TEX_TYPE.TEXTURE_2D,
            width,
            height,
            depth: 1,
            arraySize: 1,
            mipLevels: 1,
            format: isSRGB ? EN_FORMAT.R8G8B8A8_UNORM_SRGB : EN_FORMAT.R8G8B8A8_UNORM,
            sampleCount: 1,
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.SHADER_RESOURCE,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            clear: {},
            layout: EN_RESOURCE_STATE.SHADER_RESOURCE,
            name: texture.getName(),
        };

        const imageData = texture.getImage() as Uint8Array;
        const buffer = imageData.slice();
        const blob = new Blob([buffer], { type: 'application/octet-stream' });
        const imageBitmap = await createImageBitmap(blob);

        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
        if (!ctx) {
            throw new Error('Failed to get 2D context');
        }
        ctx.drawImage(imageBitmap, 0, 0);
        const pixelData = ctx.getImageData(0, 0, width, height).data;

        const stride = getFormatStride(desc.format);
        const data: SubresourceData = {
            dataPtr: pixelData,
            rowRitch: width * stride,
            slicePitch: width * height * stride
        };

        const res = this._graphicsDevice.createTexture(desc, [data]);
        imageBitmap.close();

        return res;
    }

    private _accessorToVec3Array(accessor: any): vec3[] {
        const arr = accessor.getArray(); // Float32Array
        const count = accessor.getCount();
        const output: vec3[] = new Array(count);

        for (let i = 0; i < count; i++) {
            const offset = i * 3; // vec3
            output[i] = vec3.fromValues(arr[offset], arr[offset + 1], arr[offset + 2]);
        }

        return output;
    }

    private _accessorToVec2Array(accessor: any): vec2[] {
        const arr = accessor.getArray(); // Float32Array
        const count = accessor.getCount();
        const output: vec2[] = new Array(count);

        for (let i = 0; i < count; i++) {
            const offset = i * 2; // vec2
            output[i] = vec2.fromValues(arr[offset], arr[offset + 1]);
        }

        return output;
    }

    private _accessorToIndexArray(accessor: any): number[] {
        const arr = accessor.getArray(); // Uint16Array / Uint32Array
        return Array.from(arr);
    }

    private _vec4ArrayToFloat32Array(tangents: vec4[]): Float32Array<ArrayBuffer> {
        const arr = new Float32Array(tangents.length * 4);
        for (let i = 0; i < tangents.length; i++) {
            arr[i * 4 + 0] = tangents[i][0];
            arr[i * 4 + 1] = tangents[i][1];
            arr[i * 4 + 2] = tangents[i][2];
            arr[i * 4 + 3] = tangents[i][3];
        }
        return arr;
    }

    private _createVertexBuffer(vertexData: Float32Array<ArrayBuffer>): WGPUBuffer {
        const desc: GPUBufferDesc = {
            size: vertexData.byteLength,
            name: 'mesh vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.VERTEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: vertexData.byteLength / Float32Array.BYTES_PER_ELEMENT,
        }

        return this._graphicsDevice.createBuffer(desc, vertexData);
    }

    private _createIndexBuffer(indices: Accessor): WGPUBuffer {
        const indexArray = indices.getArray();
        if (!indexArray) {
            throw new Error('Index accessor does not have an array');
        }

        const indexData = new Uint32Array(indexArray);

        const desc: GPUBufferDesc = {
            size: indexData.byteLength,
            name: 'mesh vertex buffer',
            usage: EN_USAGE.DEFAULT,
            bindFlags: EN_BIND_FLAG.INDEX_BUFFER,
            miscFlags: EN_RESOURCE_MISC_FLAG.NONE,
            stride: 0,
            count: indexData.byteLength / Uint32Array.BYTES_PER_ELEMENT,
        }

        return this._graphicsDevice.createBuffer(desc, indexData);
    }

    private _generateTangentData(
        positions: vec3[],
        normals: vec3[],
        uvs: vec2[],
        indices: number[]
    ): vec4[] {
        const tangents: vec4[] = new Array(positions.length)
            .fill(0)
            .map(() => vec4.create());

        for (let i = 0; i < indices.length; i += 3) {
            const i0 = indices[i + 0];
            const i1 = indices[i + 1];
            const i2 = indices[i + 2];

            const v0 = positions[i0];
            const v1 = positions[i1];
            const v2 = positions[i2];

            let uv0 = vec2.clone(uvs[i0]);
            let uv1 = vec2.clone(uvs[i1]);
            let uv2 = vec2.clone(uvs[i2]);

            uv0[1] *= -1;
            uv1[1] *= -1;
            uv2[1] *= -1;

            const n0 = normals[i0];
            const n1 = normals[i1];
            const n2 = normals[i2];

            const facenormal = vec3.create();
            vec3.add(facenormal, n0, n1);
            vec3.add(facenormal, facenormal, n2);
            vec3.normalize(facenormal, facenormal);

            const e1 = vec3.create();
            const e2 = vec3.create();
            vec3.subtract(e1, v1, v0);
            vec3.subtract(e2, v2, v0);

            const s1 = uv1[0] - uv0[0];
            const s2 = uv2[0] - uv0[0];
            const t1 = uv1[1] - uv0[1];
            const t2 = uv2[1] - uv0[1];

            const denom = s1 * t2 - s2 * t1;
            if (Math.abs(denom) < 1e-8) {
                console.warn('Denom is zero when generating tangents');
                continue;
            }

            const r = 1.0 / denom;

            const sdir = vec3.create();
            const tdir = vec3.create();

            const tmp1 = vec3.create();
            const tmp2 = vec3.create();
            vec3.scale(tmp1, e1, t2);
            vec3.scale(tmp2, e2, t1);
            vec3.subtract(sdir, tmp1, tmp2);
            vec3.scale(sdir, sdir, r);

            vec3.scale(tmp1, e2, s1);
            vec3.scale(tmp2, e1, s2);
            vec3.subtract(tdir, tmp1, tmp2);
            vec3.scale(tdir, tdir, r);

            const tangent = vec3.create();
            const dot = vec3.dot(facenormal, sdir);
            vec3.scale(tmp1, facenormal, dot);
            vec3.subtract(tangent, sdir, tmp1);
            vec3.normalize(tangent, tangent);

            const cross = vec3.create();
            vec3.cross(cross, tangent, facenormal);
            const sign = vec3.dot(cross, tdir) < 0 ? -1 : 1;

            const t = vec4.fromValues(tangent[0], tangent[1], tangent[2], sign);

            for (const idx of [i0, i1, i2]) {
                vec4.add(tangents[idx], tangents[idx], t);
            }
        }

        for (let i = 0; i < tangents.length; i++) {
            const t = tangents[i];
            const tangentVec = vec3.fromValues(t[0], t[1], t[2]);
            vec3.normalize(tangentVec, tangentVec);
            tangents[i] = vec4.fromValues(tangentVec[0], tangentVec[1], tangentVec[2], t[3]);
        }

        return tangents;
    }
}
