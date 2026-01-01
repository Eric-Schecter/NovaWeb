import { vec4, mat4, vec3, quat, vec2, mat3 } from "gl-matrix";


export class ArcBallController {
    private _up = vec3.fromValues(0.0, 0.0, 1.0);

    private _focus = vec3.fromValues(0, 0, 0);

    private _pos = vec3.fromValues(2, 2, 2);

    private _preMousePos = vec2.create();

    private _isDragging = false;

    private _rotation = quat.create();

    private _motion = vec4.create();

    private _zoom = 0;

    private _viewMatrixInv = mat4.create();

    private _viewMatrix = mat4.create();

    private _needUpdate = true;

    constructor(private _canvas: HTMLCanvasElement) {
        this._registerEvents();
    }

    public get needUpdate() {
        return this._needUpdate;
    }

    public get getUp() {
        return this._up;
    }

    public get getPos() {
        return this._pos;
    }

    public get getFocus() {
        return this._focus;
    }

    public getMatrix() {
        if (!this._needUpdate) {
            return this._viewMatrix;
        }

        const dir = vec3.sub(vec3.create(), this._focus, this._pos);

        const currentZoom = vec3.len(dir);

        const zAxis = vec3.normalize(vec3.create(), dir);
        const xAxis = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), zAxis, vec3.normalize(vec3.create(), this._up)));
        const yAxis = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), xAxis, zAxis));

        const zoomOffset = vec3.fromValues(0, 0, this._zoom * currentZoom);

        const motion = vec4.transformMat4(vec4.create(), vec4.scale(vec4.create(), this._motion, currentZoom), this._viewMatrixInv);
        const motionVec3 = vec3.fromValues(motion[0], motion[1], motion[2]);
        const motionMat4 = mat4.translate(mat4.create(), mat4.create(), motionVec3);

        const focusMat4 = mat4.translate(mat4.create(), mat4.create(), this._focus);
        const focusMat4Inv = mat4.invert(mat4.create(), focusMat4) as mat4;

        const centerTranslation = mat4.mul(mat4.create(), motionMat4, focusMat4Inv);

        const zoomMat4 = mat4.translate(mat4.create(), mat4.create(), vec3.fromValues(0, 0, -currentZoom));
        const zoomOffsetMat4 = mat4.translate(mat4.create(), mat4.create(), zoomOffset);
        const translation = mat4.mul(mat4.create(), zoomOffsetMat4, zoomMat4);

        const currMat3 = mat3.fromValues(
            xAxis[0], yAxis[0], -zAxis[0],
            xAxis[1], yAxis[1], -zAxis[1],
            xAxis[2], yAxis[2], -zAxis[2]
        );
        const rotation = quat.fromMat3(quat.create(), currMat3);
        quat.normalize(rotation, rotation);

        const rotationQuat = quat.mul(quat.create(), this._rotation, rotation);
        const rotationMat4 = mat4.fromQuat(mat4.create(), rotationQuat);

        const viewMatrix = centerTranslation;
        mat4.mul(viewMatrix, rotationMat4, viewMatrix);
        mat4.mul(viewMatrix, translation, viewMatrix);

        mat4.invert(this._viewMatrixInv, viewMatrix);

        this._up = vec3.fromValues(
            this._viewMatrixInv[4],
            this._viewMatrixInv[5],
            this._viewMatrixInv[6]
        );

        this._pos = vec3.fromValues(
            this._viewMatrixInv[12],
            this._viewMatrixInv[13],
            this._viewMatrixInv[14]
        );

        const focus = vec3.fromValues(
            this._viewMatrixInv[8],
            this._viewMatrixInv[9],
            this._viewMatrixInv[10]
        );
        const dis = vec3.len(vec3.sub(vec3.create(), this._focus, this._pos));
        vec3.sub(this._focus, this._pos, vec3.scale(vec3.create(), focus, dis));

        this._needUpdate = false;

        this._viewMatrix = viewMatrix;

        return this._viewMatrix;
    }

    public destroy() {
        this._canvas.removeEventListener('mousedown', this._mousedown);
        this._canvas.removeEventListener('mousemove', this._mousemove);
        window.removeEventListener('mouseup', this._mouseup);
        this._canvas.removeEventListener('wheel', this._wheel);
    }

    public rotate(curPos: vec2) {
        const mouseCurrBall = this._screenToArcball(curPos);
        const mousePrevBall = this._screenToArcball(this._preMousePos);

        quat.normalize(this._rotation, quat.mul(this._rotation, mouseCurrBall, mousePrevBall));

        this._needUpdate = true;
    }

    public zoom(delta: number) {
        this._zoom = delta;

        this._needUpdate = true;
    }

    public pan(delta: vec2) {
        this._motion = vec4.fromValues(delta[0], delta[1], 0, 0);

        this._needUpdate = true;
    }

    private _reset() {
        this._rotation = quat.create();
        this._zoom = 0;
        this._motion = vec4.create();
    }

    private _screenToNDC(pos: vec2, size: vec2) {
        const ndc = vec2.create();
        ndc[0] = (2 * pos[0]) / size[0] - 1;
        ndc[1] = -(1 - (2 * pos[1]) / size[1]);
        ndc[0] = Math.max(Math.min(ndc[0], 1), -1);
        ndc[1] = Math.max(Math.min(ndc[1], 1), -1);
        ndc[1] = -ndc[1];
        return ndc;
    }

    private _screenToArcball(p: vec2) {
        const dist = vec2.dot(p, p);
        if (dist <= 1) {
            const z = Math.sqrt(Math.max(0, 1 - dist));
            const q = quat.create();
            quat.set(q, p[0], p[1], z, 0.0);
            return q;
        }

        const proj = vec2.normalize(vec2.create(), p);
        const q = quat.create();
        quat.set(q, proj[0], proj[1], 0.0, 0.0);
        return q;
    }

    private _mousedown = (e: MouseEvent) => {
        this._isDragging = true;
        this._preMousePos = this._screenToNDC(vec2.fromValues(e.offsetX, e.offsetY), vec2.fromValues(this._canvas.width, this._canvas.height));
    }

    private _mousemove = (e: MouseEvent) => {
        if (!this._isDragging) {
            return;
        }

        this._reset();

        const curMousePos = this._screenToNDC(vec2.fromValues(e.offsetX, e.offsetY), vec2.fromValues(this._canvas.width, this._canvas.height));
        if (e.button === 0) {
            this.rotate(curMousePos)
        } else if (e.button === 2) {
            this.pan(curMousePos);
        }
        this._preMousePos = curMousePos;
    }

    private _mouseup = () => {
        this._isDragging = false;
    }

    private _wheel = (e: WheelEvent) => {
        this._reset();

        this.zoom(-e.deltaY * 0.01);
    }

    private _registerEvents() {
        this._canvas.addEventListener('mousedown', this._mousedown);
        this._canvas.addEventListener('mousemove', this._mousemove);
        window.addEventListener('mouseup', this._mouseup);
        this._canvas.addEventListener('wheel', this._wheel);
    }
}
