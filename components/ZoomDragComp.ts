

import { _decorator, Component, Node, UITransform, Camera, Vec3, EventTouch, Vec2, CCFloat, Label, macro, view, Size, Rect, math, input, Input, EventMouse, director, Canvas, Layers, Widget, Enum } from 'cc';
const { ccclass, property } = _decorator;

/**
 * 
 * 一个支持单指拖动、双指/滚轮缩放，并带边界限制的交互组件。
 * 
 * @class ZoomDragComp
 * @description 处理指定 Canvas 节点上的触摸输入，为目标节点实现单指拖动和双指捏合缩放。
 *              同时支持鼠标滚轮缩放。节点的移动范围会被限制在指定的遮罩节点边界内。
 *              组件会自动尝试查找场景中的 Canvas 和 UI 相机。
 *              **初始状态**: 组件总是会计算并应用一个初始缩放值，使得目标节点的内容尺寸适应并铺满遮罩节点区域。
 *                         然后，应用编辑器中配置的 `初始偏移量` 来设置目标节点的初始位置。
 *
 * **核心假设与限制 (针对当前实现):**
 * - **节点层级:** 目标节点 (Target) 必须是遮罩节点 (Mask) 的直接子节点。
 * - **锚点:** 目标节点 (Target) 和 遮罩节点 (Mask) 的锚点必须都设置为中心 (0.5, 0.5)。
 * - **遮罩尺寸:** 遮罩节点 (Mask) 代表了期望的完整视图区域。
 * - **自动查找:** 组件使用 `getComponentInChildren` 查找第一个 Canvas 和 Camera。
 *
 * **使用方法:**
 * 1. 将此组件挂载到一个节点上。
 * 2. 分配 `Target` 和 `Mask` 节点 (确保 Target 是 Mask 的直接子节点，锚点均为 0.5, 0.5)。
 * 3. 配置遮罩尺寸 (如需适应屏幕，使用 Widget)。
 * 4. 配置 `初始偏移量`。
 * 5. 配置其他属性 (Max Scale, Sensitivity 等)。
 */
export enum AdaptMode {
    TargetFitMask = 0, // 目标节点适应遮罩
    MaskFitTarget = 1  // 遮罩适应目标节点
}
export enum AdaptAxis {
    None = 0,    // 不适应
    Width = 1,   // 只适应宽
    Height = 2,  // 只适应高
    Both = 3     // 宽高都适应（原有行为）
}
@ccclass('ZoomDragComp')
export class ZoomDragComp extends Component {

    // ** 不再需要编辑器指定 Canvas 和 Camera **
    // @property({ type: Node, displayName: "画布节点", tooltip: "场景 Canvas 节点" })
    // canvasNode: Node = null!;
    // @property({ type: Camera, displayName: "相机", tooltip: "场景主相机" })
    // camera: Camera = null!;
    @property({ type: Enum(AdaptMode), displayName: "适应模式", tooltip: "选择目标节点适应遮罩，或遮罩适应目标节点" })
    adaptMode: AdaptMode = AdaptMode.TargetFitMask;
    @property({ type: Node, displayName: "目标节点", tooltip: "需要进行缩放和拖动的节点" })
    target: Node = null!;
    @property({ type: Enum(AdaptAxis), displayName: "适应轴向", tooltip: "选择适应宽度、高度、都适应，或不适应" })
    adaptAxis: AdaptAxis = AdaptAxis.Both;

    @property({ type: Node, displayName: "遮罩节点", tooltip: "限制拖动范围的节点" })
    maskNode: Node = null!;

    @property({
        displayName: "初始偏移量",
        tooltip: "目标节点在自动铺满遮罩后的初始位置偏移量 (相对于遮罩中心)",
    })
    customOffset: Vec2 = new Vec2(0, 0);

    @property({ type: CCFloat, displayName: "最大缩放倍数", tooltip: "允许的最大放大倍数 (相对于铺满遮罩的状态)", min: 1.0, slide: true, range: [1.0, 10.0], step: 0.01 })
    maxScale: number = 3.0;

    @property({ type: CCFloat, displayName: "缩放灵敏度", tooltip: "数值越大越灵敏 (影响双指和滚轮缩放)", min: 0.1, slide: true, range: [0.1, 5.0], step: 0.1 })
    scaleSensitivity: number = 0.5;

    @property({ type: CCFloat, displayName: "拖动灵敏度", tooltip: "数值越大则拖动越快", min: 0.1, slide: true, range: [0.1, 5.0], step: 0.1 })
    moveSensitivity: number = 1.0;

    @property({ displayName: "启用缩放", tooltip: "是否允许双指和滚轮缩放" })
    enableZoom: boolean = true;

    @property({ displayName: "启用拖动", tooltip: "是否允许单指拖动" })
    enableDrag: boolean = true;

    @property({
        displayName: "启用调试日志",
        tooltip: "是否在控制台打印详细的调试信息"
    })
    enableDebugLog: boolean = false;

    private _eventBound: boolean = false; // 标记是否已经绑定事件
    // --- 私有变量 ---
    private canvasNode: Node | null = null;       // Canvas 节点引用
    private camera: Camera | null = null;         // 相机引用
    private _canvasTransform: UITransform | null = null;
    private _maskTransform: UITransform | null = null;
    private _isDragging: boolean = false;      // 是否正在拖动
    private _isZooming: boolean = false;      // 是否正在缩放
    private _lastTouchDistance: number = 0;    // 上次双指触摸距离
    private _lastTargetPos: Vec3 = new Vec3(); // 上次触摸开始时目标节点的位置
    private _touchCenterInWorld: Vec3 = new Vec3(); // 双指触摸中心点的世界坐标
    private _touchCenterInNode: Vec3 = new Vec3(); // 双指触摸中心点相对于目标节点的本地坐标
    private _calculatedMinScale: number = 1.0; // 存储 *基于覆盖遮罩计算出* 的最小缩放值
    private _effectiveMinScale: number = 1.0;  // 存储 *运行时实际生效* 的最小缩放限制 (现在总是等于 _calculatedMinScale)
    private _initialScaleApplied: boolean = false; // 确保只显示一次
    private _originalTargetScale: Vec3 | null = null;

    start() {
        // 只初始化 canvasNode/camera/maskTransform，不再强制 target 必须有
        if (!this.canvasNode) {
            this.canvasNode = director.getScene()?.getComponentInChildren(Canvas)?.node;
        }
        if (!this.camera) {
            this.camera = this.canvasNode?.getComponentInChildren(Camera) || director.getScene()?.getComponentInChildren(Camera);
        }
        if (this.canvasNode && !this._canvasTransform) {
            this._canvasTransform = this.canvasNode.getComponent(UITransform);
        }
        if (this.maskNode && !this._maskTransform) {
            this._maskTransform = this.maskNode.getComponent(UITransform);
            if (!this.maskNode.getComponent(Widget)) {
                console.warn("ZoomDragComp: maskNode 没有 Widget 组件，可能无法正确自适应。");
            }
        }

        // 不再因为 target/maskNode 为空就禁用组件
        if (!this.canvasNode || !this._canvasTransform || !this.camera || !this.maskNode || !this._maskTransform) {
            // 不禁用组件，允许后续 setTarget
            return;
        }

        // 只有 target 存在时才初始化
        if (this.target) {
            this.scheduleOnce(() => {
                if (this.enableDebugLog) console.log("[ZoomDragComp] Scheduling initial scale update in next frame (start).");
                this._updateInitialScale();
            }, 0);
        }
    }

    update(deltaTime: number) {

    }

    onLoad() {
        this.canvasNode = director.getScene()?.getComponentInChildren(Canvas)?.node;
        if (this.canvasNode) {
            this._canvasTransform = this.canvasNode.getComponent(UITransform);
            this.camera = this.canvasNode.getComponentInChildren(Camera);
        }
        if (!this.camera) {
            this.camera = director.getScene()?.getComponentInChildren(Camera);
        }
        if (this.maskNode) {
            this._maskTransform = this.maskNode.getComponent(UITransform);
        }
        this._initialScaleApplied = false;

        // 只要 canvasNode、camera、maskNode 存在就绑定事件，target 允许为空
        if (!this.canvasNode || !this._canvasTransform || !this.camera || !this.maskNode || !this._maskTransform) {
            // 允许后续 setTarget
            return;
        }

        // 绑定事件（不依赖 target）
        this.canvasNode.on(Node.EventType.TOUCH_START, this._onTouchStartCanvas, this);
        this.canvasNode.on(Node.EventType.TOUCH_MOVE, this._onTouchMoveCanvas, this);
        this.canvasNode.on(Node.EventType.TOUCH_END, this._onTouchEndCanvas, this);
     /*    this.canvasNode.on(Node.EventType.TOUCH_CANCEL, this._onTouchEndCanvas, this); */
        input.on(Input.EventType.MOUSE_WHEEL, this._onMouseWheel, this);
        view.on('canvas-resize', this._onCanvasResize, this);
        this.maskNode.on(Node.EventType.SIZE_CHANGED, this._onMaskNodeResize, this);
    }

    onDestroy() {
        if (this.canvasNode) {
            this.canvasNode.off(Node.EventType.TOUCH_START, this._onTouchStartCanvas, this);
            this.canvasNode.off(Node.EventType.TOUCH_MOVE, this._onTouchMoveCanvas, this);
            this.canvasNode.off(Node.EventType.TOUCH_END, this._onTouchEndCanvas, this);
            this.canvasNode.off(Node.EventType.TOUCH_CANCEL, this._onTouchEndCanvas, this);
        }
        input.off(Input.EventType.MOUSE_WHEEL, this._onMouseWheel, this);
        view.off('canvas-resize', this._onCanvasResize, this);
        if (this.maskNode) {
            this.maskNode.off(Node.EventType.SIZE_CHANGED, this._onMaskNodeResize, this);
        }
        this._eventBound = false; // 解绑后设为 false
    }

    /**
 * 动态设置遮罩节点
 * @param newMaskNode 新的遮罩节点
 * @param reset 是否重置目标节点缩放和位置（可选，默认true）
 */
    public setMaskNode(newMaskNode: Node, reset: boolean = true): boolean {
        if (!newMaskNode) {
            console.error("ZoomDragComp: 无效的遮罩节点");
            return false;
        }
        const maskTransform = newMaskNode.getComponent(UITransform);
        if (!maskTransform) {
            console.error("ZoomDragComp: 遮罩节点缺少 UITransform 组件");
            return false;
        }
        // 解绑旧的尺寸变化事件
        if (this.maskNode) {
            this.maskNode.off(Node.EventType.SIZE_CHANGED, this._onMaskNodeResize, this);
        }
        this.maskNode = newMaskNode;
        this._maskTransform = maskTransform;
        // 绑定新的尺寸变化事件
        newMaskNode.on(Node.EventType.SIZE_CHANGED, this._onMaskNodeResize, this);
        if (reset) {
            this.scheduleOnce(() => {
                this._updateInitialScale();
            }, 0);
        }
        if (this.enableDebugLog) {
            console.log("[ZoomDragComp] 遮罩节点已更新:", newMaskNode.name);
        }
        this._bindEventsIfNeeded(); // 添加这一行
        return true;
    }


    /**
   * 动态设置目标节点
   * @param newTarget 新的目标节点
   * @param resetScale 是否重置缩放 (可选，默认true)
   */

    public setTarget(newTarget: Node, resetScale: boolean = true): boolean {
        if (!newTarget) {
            console.error("ZoomDragComp: 无效的目标节点");
            return false;
        }
        if (!this.maskNode) {
            console.error("ZoomDragComp: maskNode 未设置，无法设置 target");
            return false;
        }
        if (newTarget.parent !== this.maskNode) {
            console.warn("ZoomDragComp: 目标节点应该是遮罩节点的直接子节点");
            return false;
        }
        const targetTransform = newTarget.getComponent(UITransform);
        if (!targetTransform) {
            console.error("ZoomDragComp: 目标节点缺少 UITransform 组件");
            return false;
        }
        this.target = newTarget;
        this._isDragging = false;
        this._isZooming = false;
        this._lastTouchDistance = 0;
        this._initialScaleApplied = false;
        if (resetScale) {
            this.scheduleOnce(() => {
                this._updateInitialScale();
            }, 0);
        }
        if (this.enableDebugLog) {
            console.log("[ZoomDragComp] 目标节点已更新:", newTarget.name);
        }
        this._bindEventsIfNeeded(); // 添加这一行
        return true;
    }

    /**
     * 获取当前目标节点
     */
    public getTarget(): Node {
        return this.target;
    }

    /**
     * 重置目标节点到初始状态
     */
    public resetTarget() {
        if (!this.target) return;
        this._initialScaleApplied = false;
        this.scheduleOnce(() => {
            this._updateInitialScale();
        }, 0);
    }

    /**
     * 响应 canvas-resize 事件，延迟调用更新函数
     */
    private _onCanvasResize() {
        this.scheduleOnce(() => {
            if (this.enableDebugLog) console.log("[ZoomDragComp] Canvas resized, updating initial scale in next frame (canvas-resize).");
            this._updateInitialScale();
        }, 0);
    }

    /**
     * 响应 maskNode 尺寸变化事件，延迟调用更新函数
     */
    private _onMaskNodeResize() {
        this.scheduleOnce(() => {
            if (this.enableDebugLog) console.log("[ZoomDragComp] MaskNode resized, updating initial scale in next frame (mask-resize).");
            this._updateInitialScale();
        }, 0);
    }

    // --- 统一在 Canvas 上处理触摸事件 ---
    private _onTouchStartCanvas(event: EventTouch) {
        const touches = event.getTouches();
        if (this.enableDebugLog) console.log(`[触摸输入] 画布 TOUCH_START: ${touches.length} 个触摸点.`);

        if (this.enableZoom && touches.length >= 2) {
            // --- 开始缩放 --- 
            if (this.enableDebugLog) console.log(`    -> 开始缩放`);
            this._isZooming = true;
            this._isDragging = false; // 确保停止拖动状态

            const touch1 = touches[0];
            const touch2 = touches[1];

            // 计算初始触摸距离
            const pos1 = touch1.getLocation();
            const pos2 = touch2.getLocation();
            this._lastTouchDistance = Vec2.distance(pos1, pos2);

            // 计算触摸中心点世界坐标
            const centerScreen = pos1.add(pos2).multiplyScalar(0.5);
            this.camera.screenToWorld(new Vec3(centerScreen.x, centerScreen.y, 0), this._touchCenterInWorld);

            // 计算触摸中心点在目标节点本地坐标系下的位置
            try {
                this.target.inverseTransformPoint(this._touchCenterInNode, this._touchCenterInWorld);
            } catch (e) {
                console.error("Error in inverseTransformPoint on start: ", e);
                this._isZooming = false; // 出错则取消缩放
                return;
            }
            // 记录当前目标节点位置 (虽然在当前逻辑中可能没直接用，但保留可能有用)
            this._lastTargetPos.set(this.target.getPosition());

        } else if (this.enableDrag && touches.length === 1) {
            // --- 可能开始拖动 --- 
            // 仅当没有在缩放时才开始拖动
            if (!this._isZooming) {
                if (this.enableDebugLog) console.log(`    -> 可能开始拖动`);
                this._isDragging = true;
                this._isZooming = false; // 确保停止缩放状态
            }
        } else {
            // 0 个触摸点或其他情况，重置状态
            this._isDragging = false;
            this._isZooming = false;
        }
    }


    private _onTouchMoveCanvas(event: EventTouch) {
        const touches = event.getTouches();
        if (this.enableDebugLog) console.log(`[触摸输入] 画布 TOUCH_MOVE: ${touches.length} 个触摸点. 是否拖动中=${this._isDragging}, 是否缩放中=${this._isZooming}`);

        // ** 在处理具体逻辑前检查总开关 **
        if (this.enableZoom && this._isZooming && touches.length >= 2) {
            // --- 处理缩放 --- 
            if (this.enableDebugLog) console.log(`    -> 处理缩放中`);
            const touch1 = touches[0];
            const touch2 = touches[1];

            // 计算当前触摸距离
            const pos1 = touch1.getLocation();
            const pos2 = touch2.getLocation();
            const currentTouchDistance = Vec2.distance(pos1, pos2);

            // 立刻更新上次触摸距离，为本次及后续计算做准备
            const prevLastTouchDistance = this._lastTouchDistance;
            this._lastTouchDistance = currentTouchDistance;

            // --- 改为乘法缩放 --- 
            let currentScale = this.target.getScale().x;
            let scaleFactor = 1.0;
            // 防止除以0 或在初始触摸时 prev=0 的情况
            if (prevLastTouchDistance > 0.01) {
                scaleFactor = currentTouchDistance / prevLastTouchDistance;
                scaleFactor = 1 + (scaleFactor - 1) * this.scaleSensitivity;
            }

            // 计算新的缩放值
            let newScale = currentScale * scaleFactor;

            // 使用 _effectiveMinScale 进行限制
            // 最大缩放限制改为相对于铺满状态的倍数
            newScale = math.clamp(newScale, this._effectiveMinScale, this._effectiveMinScale * this.maxScale);

            if (Math.abs(newScale - currentScale) < 0.001) {
                return; // 缩放变化小，无需处理
            }

            const originalPos = this.target.getPosition().clone();
            const currentCenterScreen = pos1.add(pos2).multiplyScalar(0.5);
            const currentTouchCenterInWorld = new Vec3();
            this.camera.screenToWorld(new Vec3(currentCenterScreen.x, currentCenterScreen.y, 0), currentTouchCenterInWorld);

            this.target.setScale(new Vec3(newScale, newScale, 1));

            const centerInWorldAfterScale = new Vec3();
            Vec3.transformMat4(centerInWorldAfterScale, this._touchCenterInNode, this.target.worldMatrix);
            const moveDelta = currentTouchCenterInWorld.subtract(centerInWorldAfterScale);

            const finalPos = originalPos.add(moveDelta);
            finalPos.z = 0; // 强制 Z 坐标为 0
            this.target.setPosition(finalPos);

            this._checkPositionBoundary();

        } else if (this.enableDrag && this._isDragging && touches.length === 1) {
            // --- 处理拖动 --- 
            if (this.enableDebugLog) console.log(`    -> 处理拖动中`);
            let delta = event.getDelta();
            delta = delta.multiplyScalar(this.moveSensitivity);
            const currentPos = this.target.getPosition();
            const newPos = currentPos.add(new Vec3(delta.x, delta.y, 0));
            newPos.z = 0; // 确保 Z 为 0
            this.target.setPosition(newPos);
            this._checkPositionBoundary();
        } else if (this.enableZoom && this._isZooming && touches.length < 2) {
            // 如果之前在缩放，但现在触摸点少于2个了，应该停止缩放
            if (this.enableDebugLog) console.log(`    -> 触摸点少于2，停止缩放`);
            this._isZooming = false;
            this._lastTouchDistance = 0;
            if (this.enableDrag && touches.length === 1) {
                if (this.enableDebugLog) console.log(`    -> 转为拖动`);
                this._isDragging = true;
            }
        } else if (this.enableZoom && !this._isZooming && touches.length >= 2) {
            // --- 在 MOVE 事件中检测到双指，但当前状态不是缩放 -> 强制开始缩放 --- 
            if (this.enableDebugLog) console.log(`    -> 在 MOVE 中检测到双指，强制开始缩放`);
            this._isZooming = true;   // 切换状态
            this._isDragging = false;

            // 执行缩放初始化逻辑
            const touch1 = touches[0];
            const touch2 = touches[1];
            const pos1 = touch1.getLocation();
            const pos2 = touch2.getLocation();
            this._lastTouchDistance = Vec2.distance(pos1, pos2);
            const centerScreen = pos1.add(pos2).multiplyScalar(0.5);
            this.camera.screenToWorld(new Vec3(centerScreen.x, centerScreen.y, 0), this._touchCenterInWorld);
            try {
                this.target.inverseTransformPoint(this._touchCenterInNode, this._touchCenterInWorld);
            } catch (e) {
                console.error("Error in inverseTransformPoint on move-start zoom: ", e);
                this._isZooming = false; // 出错则取消
                return;
            }
            this._lastTargetPos.set(this.target.getPosition());
        }
    }

    private _onTouchEndCanvas(event: EventTouch) {
        const touches = event.getTouches();
        const remainingTouches = touches.length;

        if (this.enableDebugLog) console.log(`[触摸输入] 画布 TOUCH_END/CANCEL: 剩余 ${remainingTouches} 个触摸点. 当前是否拖动中=${this._isDragging}, 是否缩放中=${this._isZooming}`);

        if (this._isZooming) {
            if (remainingTouches < 2) {
                if (this.enableDebugLog) console.log(`    -> 停止缩放 (剩余触摸点 ${remainingTouches})`);
                this._isZooming = false;
                this._lastTouchDistance = 0;
                if (this.enableDrag && remainingTouches === 1) {
                    if (this.enableDebugLog) console.log(`    -> 转为拖动`);
                    this._isDragging = true;
                }
            }
        } else if (this._isDragging) {
            if (remainingTouches === 0) {
                if (this.enableDebugLog) console.log(`    -> 停止拖动 (无剩余触摸点)`);
                this._isDragging = false;
            }
        }

        if (remainingTouches === 0) {
            if (this.enableDebugLog) console.log(`    -> 所有触摸结束，重置状态`);
            this._isDragging = false;
            this._isZooming = false;
            this._lastTouchDistance = 0;
        }
    }

    /**
     * 检查并限制目标节点的位置，确保它总是在遮罩节点范围内（无黑边）
     */
    private _checkPositionBoundary() {
        const targetScale = this.target.getScale().x; // 假设等比缩放
        const targetUITransform = this.target.getComponent(UITransform);
        const maskSize = this._maskTransform!.contentSize;

        if (!targetUITransform) return;

        const targetContentSize = targetUITransform.contentSize;
        const scaledTargetWidth = targetContentSize.width * targetScale;
        const scaledTargetHeight = targetContentSize.height * targetScale;
        const targetPos = this.target.getPosition();
        const halfScaledWidth = scaledTargetWidth * 0.5;
        const halfScaledHeight = scaledTargetHeight * 0.5;
        const maskHalfWidth = maskSize.width * 0.5;
        const maskHalfHeight = maskSize.height * 0.5;

        let minX = maskHalfWidth - halfScaledWidth;
        let maxX = -maskHalfWidth + halfScaledWidth;
        let minY = maskHalfHeight - halfScaledHeight;
        let maxY = -maskHalfHeight + halfScaledHeight;

        let finalX = targetPos.x;
        let finalY = targetPos.y;

        if (scaledTargetWidth <= maskSize.width) {
            finalX = math.clamp(targetPos.x, -maskHalfWidth + halfScaledWidth, maskHalfWidth - halfScaledWidth);
        } else {
            finalX = math.clamp(targetPos.x, minX, maxX);
        }

        if (scaledTargetHeight <= maskSize.height) {
            finalY = math.clamp(targetPos.y, -maskHalfHeight + halfScaledHeight, maskHalfHeight - halfScaledHeight);
        } else {
            finalY = math.clamp(targetPos.y, minY, maxY);
        }

        if (finalX !== targetPos.x || finalY !== targetPos.y) {
            this.target.setPosition(new Vec3(finalX, finalY, targetPos.z));
        }
    }

    // --- 鼠标滚轮缩放处理 ---
    private _onMouseWheel(event: EventMouse) {
        if (!this.enableZoom) return;

        const scrollDelta = event.getScrollY();
        if (scrollDelta === 0) return;
        if (this.enableDebugLog) console.log(`[鼠标输入] 鼠标滚轮: 垂直滚动量=${scrollDelta}`);

        let currentScale = this.target.getScale().x;
        const baseScaleFactor = 1.1;
        let scaleFactor = Math.pow(baseScaleFactor, scrollDelta * this.scaleSensitivity * 0.01);
        let newScale = currentScale * scaleFactor;


        if (this.adaptAxis === AdaptAxis.None && this._originalTargetScale) {
            const minScale = this._originalTargetScale.x;
            const maxScale = minScale * this.maxScale;
            newScale = math.clamp(newScale, minScale, maxScale);
        } else {
            newScale = math.clamp(newScale, this._effectiveMinScale, this._effectiveMinScale * this.maxScale);
        }
        // 使用 _effectiveMinScale 进行限制
        // 最大缩放限制改为相对于铺满状态的倍数
        newScale = math.clamp(newScale, this._effectiveMinScale, this._effectiveMinScale * this.maxScale);

        if (Math.abs(newScale - currentScale) < 0.001) {
            return;
        }

        const mousePosScreen = event.getLocation();
        const mousePosWorld = new Vec3();
        this.camera.screenToWorld(new Vec3(mousePosScreen.x, mousePosScreen.y, 0), mousePosWorld);

        const mousePosLocal_BeforeScale = new Vec3();
        try {
            this.target.inverseTransformPoint(mousePosLocal_BeforeScale, mousePosWorld);
        } catch (e) {
            console.error("Error in inverseTransformPoint: ", e);
            return;
        }

        const originalPos = this.target.getPosition().clone();
        this.target.setScale(new Vec3(newScale, newScale, 1));

        const mousePosWorld_AfterScale = new Vec3();
        Vec3.transformMat4(mousePosWorld_AfterScale, mousePosLocal_BeforeScale, this.target.worldMatrix);

        const moveDelta = mousePosWorld.subtract(mousePosWorld_AfterScale);

        if (isNaN(moveDelta.x) || isNaN(moveDelta.y) || !isFinite(moveDelta.x) || !isFinite(moveDelta.y)) {
            console.error("Calculated moveDelta is invalid!", moveDelta);
            this.target.setPosition(originalPos);
            this.target.setScale(new Vec3(currentScale, currentScale, 1));
            return;
        }

        const finalPos = originalPos.add(moveDelta);
        finalPos.z = 0;

        if (isNaN(finalPos.x) || isNaN(finalPos.y) || !isFinite(finalPos.x) || !isFinite(finalPos.y)) {
            console.error("Calculated finalPos is invalid!", finalPos);
            this.target.setPosition(originalPos);
            this.target.setScale(new Vec3(currentScale, currentScale, 1));
            return;
        }



        this.target.setPosition(finalPos);
        this._checkPositionBoundary();
    }

    /**
     * 计算并应用初始缩放和位置
     */
    private _updateInitialScale() {
        if (!this._originalTargetScale) {
            this._originalTargetScale = this.target.getScale().clone();
        }
        if (!this._maskTransform || !this.target) {
            if (this.enableDebugLog) console.log("[ZoomDragComp] _updateInitialScale: Missing mask or target.");
            return;
        }
        const targetUITransform = this.target.getComponent(UITransform);
        if (!targetUITransform) {
            if (this.enableDebugLog) console.log("[ZoomDragComp] _updateInitialScale: Missing target UITransform.");
            return;
        }
        const maskSize = this._maskTransform.contentSize;
        const targetSize = targetUITransform.contentSize;

        if (maskSize.width <= 0 || maskSize.height <= 0 || targetSize.width <= 0 || targetSize.height <= 0) {
            if (this.enableDebugLog) {
                console.warn(`[ZoomDragComp] _updateInitialScale: maskSize=(${maskSize.width},${maskSize.height}), targetSize=(${targetSize.width},${targetSize.height})，尺寸无效，跳过适配。`);
            }
            return;
        }

        if (this.adaptAxis === AdaptAxis.None) {
            if (this._originalTargetScale) {
                this.target.setScale(this._originalTargetScale);
            }
            this._calculatedMinScale = 1;
            this._effectiveMinScale = 1;
        } else if (this.adaptMode === AdaptMode.TargetFitMask) {
            let scaleX = maskSize.width / targetSize.width;
            let scaleY = maskSize.height / targetSize.height;
            let finalScale = 1;
            if (this.adaptAxis === AdaptAxis.Width) {
                finalScale = scaleX;
            } else if (this.adaptAxis === AdaptAxis.Height) {
                finalScale = scaleY;
            } else if (this.adaptAxis === AdaptAxis.Both) {
                finalScale = Math.max(scaleX, scaleY);
            }
            this._calculatedMinScale = Math.max(finalScale, 0.01);
            this._effectiveMinScale = this._calculatedMinScale;
            this.target.setScale(finalScale, finalScale, 1);
        } else if (this.adaptMode === AdaptMode.MaskFitTarget) {
            this.maskNode.setScale(1, 1, 1);
            this.target.setScale(1, 1, 1);
            let newMaskSize = maskSize.clone();
            if (this.adaptAxis === AdaptAxis.Width) {
                newMaskSize.width = targetSize.width;
            } else if (this.adaptAxis === AdaptAxis.Height) {
                newMaskSize.height = targetSize.height;
            } else if (this.adaptAxis === AdaptAxis.Both) {
                newMaskSize.width = targetSize.width;
                newMaskSize.height = targetSize.height;
            }
            this._maskTransform.setContentSize(newMaskSize);
            this._calculatedMinScale = 1;
            this._effectiveMinScale = 1;
        }

        // ...应用初始位置和边界...
        let initialPosition = new Vec3(0, 0, 0);
        initialPosition.x = this.customOffset.x;
        initialPosition.y = this.customOffset.y;
        this.target.setPosition(initialPosition);
        this._checkPositionBoundary();
    }


    private _bindEventsIfNeeded() {
        if (this._eventBound) return;
        if (!this.canvasNode || !this._canvasTransform || !this.camera || !this.maskNode || !this._maskTransform) return;
        this.canvasNode.on(Node.EventType.TOUCH_START, this._onTouchStartCanvas, this);
        this.canvasNode.on(Node.EventType.TOUCH_MOVE, this._onTouchMoveCanvas, this);
        this.canvasNode.on(Node.EventType.TOUCH_END, this._onTouchEndCanvas, this);
        this.canvasNode.on(Node.EventType.TOUCH_CANCEL, this._onTouchEndCanvas, this);
        input.on(Input.EventType.MOUSE_WHEEL, this._onMouseWheel, this);
        view.on('canvas-resize', this._onCanvasResize, this);
        this.maskNode.on(Node.EventType.SIZE_CHANGED, this._onMaskNodeResize, this);
        this._eventBound = true;
    }
    // update(deltaTime: number) {
    //     // 通常不需要在 update 中处理触摸逻辑
    // }
}


