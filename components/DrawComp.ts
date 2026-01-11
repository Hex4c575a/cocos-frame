import { _decorator, Component, EventTouch, Node, UITransform, v3, Vec3, Vec2, Graphics, Color, JsonAsset, CCFloat, CCBoolean, Enum, EventHandler, Widget } from 'cc';
const { ccclass, property } = _decorator;
/** 
 *
 * 一个通用的绘制组件，支持多种绘制模式和笔刷。
 *
 * @class DrawComp
 * @description 一个通用的绘制组件，允许用户在指定的画板节点上进行绘制。
 * 支持两种绘制模式：拖动一个可见的"笔"节点进行绘制，或者直接触摸"画板"节点进行绘制。
 * 提供多种笔刷类型、颜色、宽度、透明度等配置选项。
 * 支持笔迹平滑、最大笔画数限制、自动重置等功能。
 *
 * 使用方法:
 * 1. 将此组件挂载到一个节点上。
 * 2. 在 Cocos Creator 编辑器中，为此组件的属性面板分配必要的节点：
 *    - 画板节点 (Canvas Node): 用户进行绘制的区域节点，必须挂载 UITransform 组件。
 *    - 笔节点 (Pen Node): (可选，仅在"拖动笔"模式下需要) 一个可见的节点，会跟随用户触摸点移动，指示当前绘制位置。
 * 3. 配置绘制属性：
 *    - 绘制模式 (Draw Mode): 选择"拖动笔"或"触摸画板"。
 *    - 笔刷类型 (Brush Type): 选择不同的笔刷效果（默认、虚线、圆形、方形、星形）。
 *    - 笔迹颜色 (Pen Color): 设置绘制线条的颜色。
 *    - 笔迹宽度 (Pen Width): 设置线条或笔触的宽度/大小。
 *    - 笔迹透明度 (Pen Opacity): 设置线条的透明度。
 *    - 平滑笔迹 (Smooth Stroke): 是否启用笔迹平滑处理。
 *    - 平滑系数 (Smooth Factor): (如果启用平滑) 控制平滑程度。
 *    - 最大笔画数 (Max Strokes): 限制用户可以绘制的总笔画数 (-1 表示无限制)。
 *    - 自动重置 (Auto Reset When Max): (如果限制了最大笔画数) 是否在达到最大数后自动清除画板。
 *    - 重置延迟 (Auto Reset Delay): (如果启用自动重置) 清除前的延迟时间。
 *    - 绘制偏移 (Draw Offset): 微调实际绘制位置相对于触摸/笔节点的偏移。
 *    - 最大笔画事件 (Max Strokes Events): (如果限制了最大笔画数) 达到最大数时触发的事件列表。
 *    - 虚线/笔刷相关属性: 根据选择的笔刷类型配置额外参数（如虚线长度、间隔，笔刷间距）。
 * 4. (可选) 在其他脚本中获取 DrawComp 实例，并设置回调函数：
 *    - `onStrokeFinished`: 每次完成一笔绘制时调用。
 *    - `onMaxStrokesReached`: 达到最大笔画数时调用。
 *    - `onReset`: 画板被重置时调用。
 * 5. (可选) 调用公共方法控制画板：
 *    - `clearDrawing()`: 清除当前所有绘制内容并重置状态。
 *    - `getRemainingStrokes()`: 获取剩余可绘制笔画数。
 *    - `setMaxStrokes(count: number)`: 动态设置最大笔画数。
 *    - `resetImmediately()`: 立即清除并重置。
 *    - `setDrawMode(mode: DrawMode)`: 动态切换绘制模式。
 *    - `getStrokesData(): StrokeData[]`: 获取所有已完成笔画的详细数据（点、时间等）。
 */
interface StrokeData {
    points: {
        x: number;
        y: number;
        timestamp: number;
    }[];
    startTime: number;
    endTime: number;
    duration: number;
}

/**
 * 绘制模式
 */
enum DrawMode {
    /** 拖动笔节点绘制 */
    拖动笔 = 0,
    /** 触摸画板绘制 */
    触摸画板 = 1,
}

/**
 * 笔刷类型
 */
enum BrushType {
    /** 默认笔刷 */
    默认 = 0,
    /** 虚线笔刷 */
    虚线 = 1,
    /** 圆形笔刷 */
    圆形 = 2,
    /** 方形笔刷 */
    方形 = 3,
    /** 星形笔刷 */
    星形 = 4,
}

@ccclass('DrawComp')
export class DrawComp extends Component {
    //画板节点
    @property({
        type: Node,
        tooltip: '画板节点',
        displayName: '画板节点'
    })
    canvasNode: Node = null;
    //笔节点
    @property({
        type: Node,
        tooltip: '笔节点，用于跟随触摸点移动',
        displayName: '笔节点'
    })
    penNode: Node = null;

    @property({
        type: Enum(DrawMode),
        tooltip: '绘制模式：拖动笔节点/触摸画板',
        displayName: '绘制模式'
    })
    drawMode: DrawMode = DrawMode.拖动笔;

    @property({
        type: Enum(BrushType),
        tooltip: '笔刷类型：默认/虚线/圆形/方形/星形',
        displayName: '笔刷类型'
    })
    brushType: BrushType = BrushType.默认;
    
    @property({
        tooltip: '笔迹颜色',
        displayName: '笔迹颜色'
    })
    penColor: Color = new Color(0, 0, 0, 255);

    @property({
        tooltip: '笔迹宽度',
        displayName: '笔迹宽度'
    })
    penWidth: number = 4;

    @property({
        tooltip: '笔迹透明度',
        range: [0, 255],
        slide: true,
        displayName: '笔迹透明度'
    })
    penOpacity: number = 255;

    @property({
        tooltip: '是否平滑笔迹',
        displayName: '平滑笔迹'
    })
    smoothStroke: boolean = true;

    @property({
        tooltip: '平滑系数，值越大笔迹越平滑',
        range: [0, 1],
        slide: true,
        visible: function(this: DrawComp) { 
            return this.smoothStroke; 
        },
        displayName: '平滑系数'
    })
    smoothFactor: number = 0.5;

    @property({
        tooltip: '最大笔画数，-1表示无限制',
        min: -1,
        displayName: '最大笔画数'
    })
    maxStrokes: number = 1;

    @property({
        tooltip: '达到最大笔画数后自动重置',
        visible: function(this: DrawComp) { 
            return this.maxStrokes !== -1; 
        },
        displayName: '自动重置'
    })
    autoResetWhenMax: boolean = true;

    @property({
        tooltip: '自动重置延迟时间(秒)', 
        visible: function(this: DrawComp) {
            return this.maxStrokes !== -1 && this.autoResetWhenMax;
        },
        displayName: '重置延迟'
    })
    autoResetDelay: number = 0.5;

    @property({
        tooltip: '绘制偏移量，可用于调整绘制位置',
        displayName: '绘制偏移'
    })
    drawOffset: Vec2 = new Vec2(0, 0);

    @property({
        type: [EventHandler],
        tooltip: '达到最大笔画数时触发的事件列表',
        displayName: '最大笔画事件',
        visible: function(this: DrawComp) { 
            return this.maxStrokes !== -1; 
        }
    })
    maxStrokesEvents: EventHandler[] = [];

    @property({
        tooltip: '虚线笔刷的线段长度',
        visible: function(this: DrawComp) { 
            return this.brushType === BrushType.虚线; 
        },
        displayName: '虚线长度'
    })
    dashLength: number = 10;

    @property({
        tooltip: '虚线笔刷的间隔长度',
        visible: function(this: DrawComp) { 
            return this.brushType === BrushType.虚线; 
        },
        displayName: '虚线间隔'
    })
    dashGap: number = 5;

    @property({
        tooltip: '笔刷间距（非默认笔刷）',
        visible: function(this: DrawComp) { 
            return this.brushType !== BrushType.默认; 
        },
        displayName: '笔刷间距'
    })
    brushSpacing: number = 10;

    @property({
        displayName: "启用调试日志",
        tooltip: "是否在控制台打印详细的调试信息"
    })
    enableDebugLog: boolean = false;

    private graphics: Graphics = null;
    private points: Vec3[] = [];  // 存储所有绘制点
    private isDrawing: boolean = false; // 是否正在绘制
    private currentStrokes: number = 0; // 当前笔画数

    private canvasSize: Vec2 = null;  // 存储画板尺寸
    private canvasUITransform: UITransform = null;  // 缓存画板的UITransform组件
    private penUITransform: UITransform = null;  // 缓存笔节点的UITransform组件

    private drawingNode: Node = null;  // 专门用于绘制的节点

    // 笔画完成回调
    public onStrokeFinished: () => void = null;
    // 达到最大笔画数回调
    public onMaxStrokesReached: () => void = null;
    // 重置回调
    public onReset: () => void = null;

    private strokesData: StrokeData[] = [];  // 存储所有笔画的数据
    private currentStrokeStartTime: number = 0;  // 当前笔画的开始时间

    private lastBrushPos: Vec3 = null;  // 上一次绘制笔触的位置

    protected onLoad(): void {
        // 获取并缓存画板的UITransform组件
        this.canvasUITransform = this.canvasNode.getComponent(UITransform);
        if (!this.canvasUITransform) {
            this.canvasUITransform = this.canvasNode.addComponent(UITransform);
        }

        // 确保画板有 Widget 组件并设置自适应
        let widget = this.canvasNode.getComponent(Widget);
        if (!widget) {
            widget = this.canvasNode.addComponent(Widget);
        }
        // 设置四边距为0，实现全屏自适应
        widget.isAlignTop = true;
        widget.isAlignBottom = true;
        widget.isAlignLeft = true;
        widget.isAlignRight = true;
        widget.top = 0;
        widget.bottom = 0;
        widget.left = 0;
        widget.right = 0;
        widget.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
        widget.updateAlignment();

        // 获取画板尺寸
        this.updateCanvasSize();

        // 创建专门的绘制层节点
        this.drawingNode = new Node('DrawingLayer');
        this.drawingNode.parent = this.canvasNode;
        const drawingTransform = this.drawingNode.addComponent(UITransform);
        
        // 给绘制层也添加 Widget 组件实现自适应
        const drawingWidget = this.drawingNode.addComponent(Widget);
        drawingWidget.isAlignTop = true;
        drawingWidget.isAlignBottom = true;
        drawingWidget.isAlignLeft = true;
        drawingWidget.isAlignRight = true;
        drawingWidget.top = 0;
        drawingWidget.bottom = 0;
        drawingWidget.left = 0;
        drawingWidget.right = 0;
        drawingWidget.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
        drawingWidget.updateAlignment();

        // 确保绘制层和画板完全一致
        drawingTransform.setContentSize(this.canvasSize.x, this.canvasSize.y);
        drawingTransform.setAnchorPoint(this.canvasUITransform.anchorPoint.x, this.canvasUITransform.anchorPoint.y);
        this.drawingNode.position = Vec3.ZERO;
        this.drawingNode.scale = Vec3.ONE;
        this.drawingNode.angle = 0;
        
        // 将绘制层设置到最上层
        this.drawingNode.setSiblingIndex(this.canvasNode.children.length - 1);

        // 确保绘制层有 Graphics 组件
        this.graphics = this.drawingNode.addComponent(Graphics);

        // 初始化Graphics设置
        this.initGraphicsStyle();
        
        // 立即应用样式
        this.graphics.stroke();
        this.graphics.fill();

        // 根据绘制模式设置事件监听
        const targetNode = this.drawMode === DrawMode.拖动笔 ? this.penNode : this.canvasNode;
        targetNode.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        targetNode.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        targetNode.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        targetNode.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        // 监听画板尺寸变化
        this.canvasNode.on(Node.EventType.SIZE_CHANGED, this.onCanvasSizeChanged, this);

        // 初始化笔节点位置到画板中心对应的世界坐标
        this.resetPenPosition();

        // 延迟一帧更新对齐，确保在动态加载时也能正确适配
        this.scheduleOnce(() => {
            widget.updateAlignment();
            drawingWidget.updateAlignment();
            this.updateCanvasSize();
        });
    }

    private initGraphicsStyle(): void {
        this.graphics.lineWidth = this.penWidth;
        this.graphics.strokeColor = new Color(
            this.penColor.r, 
            this.penColor.g, 
            this.penColor.b, 
            this.penOpacity
        );
        this.graphics.fillColor = this.graphics.strokeColor;
        
        // 设置默认的圆形笔端
        this.graphics.lineCap = Graphics.LineCap.ROUND;
        this.graphics.lineJoin = Graphics.LineJoin.ROUND;
    }

    private drawDashedLine(startX: number, startY: number, endX: number, endY: number): void {
        const dx = endX - startX;
        const dy = endY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const dashCount = Math.floor(distance / (this.dashLength + this.dashGap));
        const unitX = dx / distance;
        const unitY = dy / distance;

        let currentX = startX;
        let currentY = startY;

        for (let i = 0; i < dashCount; i++) {
            // 绘制实线段
            const dashEndX = currentX + unitX * this.dashLength;
            const dashEndY = currentY + unitY * this.dashLength;
            this.graphics.moveTo(currentX, currentY);
            this.graphics.lineTo(dashEndX, dashEndY);

            // 跳过间隔
            currentX = dashEndX + unitX * this.dashGap;
            currentY = dashEndY + unitY * this.dashGap;
        }

        // 处理剩余部分
        if (currentX < endX || currentY < endY) {
            this.graphics.moveTo(currentX, currentY);
            this.graphics.lineTo(endX, endY);
        }
    }

    /**
     * 更新画板尺寸
     */
    private updateCanvasSize(): void {
        // 确保获取最新尺寸
        this.canvasUITransform = this.canvasNode.getComponent(UITransform);
        this.canvasSize = new Vec2(
            this.canvasUITransform.width,
            this.canvasUITransform.height
        );

        // 同步更新绘制层尺寸
        if (this.drawingNode) {
            const drawingTransform = this.drawingNode.getComponent(UITransform);
            drawingTransform.setContentSize(this.canvasSize.x, this.canvasSize.y);
            // 强制更新绘制层的Widget对齐
            const drawingWidget = this.drawingNode.getComponent(Widget);
            if (drawingWidget) {
                drawingWidget.updateAlignment();
            }
        }

        if (this.enableDebugLog) {
            console.log(`[DrawComp] Canvas size updated: ${this.canvasSize.x} x ${this.canvasSize.y}`);
        }
    }

    /**
     * 画板尺寸变化回调
     */
    private onCanvasSizeChanged(): void {
        this.updateCanvasSize();
    }

    /**
     * 检查并限制坐标在画板范围内
     */
    private clampPositionToCanvas(pos: Vec3): Vec3 {
        const halfWidth = this.canvasSize.x / 2;
        const halfHeight = this.canvasSize.y / 2;
        
        // 考虑偏移量进行边界限制
        return new Vec3(
            Math.max(-halfWidth - this.drawOffset.x, Math.min(halfWidth - this.drawOffset.x, pos.x)),
            Math.max(-halfHeight - this.drawOffset.y, Math.min(halfHeight - this.drawOffset.y, pos.y)),
            0
        );
    }

    private drawBrush(x: number, y: number): void {
        switch (this.brushType) {
            case BrushType.默认:
            case BrushType.虚线:
                // 默认和虚线笔刷只需要画线，不需要额外的笔触
                break;
            case BrushType.圆形:
                this.graphics.circle(x, y, this.penWidth / 2);
                break;
            case BrushType.方形:
                const size = this.penWidth;
                this.graphics.rect(x - size/2, y - size/2, size, size);
                break;
            case BrushType.星形:
                this.drawStar(x, y, this.penWidth * 0.6, this.penWidth * 0.3, 5);
                break;
        }
    }

    private drawStar(x: number, y: number, outerRadius: number, innerRadius: number, points: number): void {
        this.graphics.moveTo(x, y + outerRadius);
        for (let i = 0; i < points * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / points;
            const px = x + radius * Math.sin(angle);
            const py = y + radius * Math.cos(angle);
            this.graphics.lineTo(px, py);
        }
        this.graphics.close();
    }

    private shouldDrawBrush(currentPos: Vec3): boolean {
        if (this.brushType === BrushType.默认) {
            return false;
        }

        if (!this.lastBrushPos) {
            this.lastBrushPos = currentPos.clone();
            return true;
        }

        const distance = Vec3.distance(currentPos, this.lastBrushPos);
        if (distance >= this.brushSpacing) {
            this.lastBrushPos = currentPos.clone();
            return true;
        }

        return false;
    }

    private onTouchStart(event: EventTouch): void {
        if (this.maxStrokes !== -1 && this.currentStrokes >= this.maxStrokes) {
            return;
        }

        this.isDrawing = true;
        this.points = [];
        this.currentStrokeStartTime = Date.now();
        this.lastBrushPos = null;  // 重置上一次笔触位置
        
        // 获取触摸点相对于画板的本地坐标
        const touchPos = event.getUILocation();
        const canvasPos = this.canvasUITransform.convertToNodeSpaceAR(new Vec3(touchPos.x, touchPos.y, 0));
        
        // 更新笔节点位置 - 转换为世界坐标
        if (this.penNode) {
            const worldPos = this.canvasUITransform.convertToWorldSpaceAR(new Vec3(canvasPos.x, canvasPos.y, 0));
            this.penNode.worldPosition = worldPos;
        }
        
        // 限制绘制范围
        const clampedPos = this.clampPositionToCanvas(canvasPos);
        
        // 记录原始点位置
        this.points.push(clampedPos);
        this.strokesData.push({
            points: [{
                x: clampedPos.x,
                y: clampedPos.y,
                timestamp: Date.now()
            }],
            startTime: this.currentStrokeStartTime,
            endTime: 0,
            duration: 0
        });
        
        // 绘制时应用偏移量
        const drawPos = new Vec3(clampedPos.x + this.drawOffset.x, clampedPos.y + this.drawOffset.y, 0);
        this.graphics.moveTo(drawPos.x, drawPos.y);
        if (this.brushType !== BrushType.默认 && this.shouldDrawBrush(drawPos)) {
            this.drawBrush(drawPos.x, drawPos.y);
            this.graphics.fill();
        }
        this.graphics.stroke();
    }

    private onTouchMove(event: EventTouch): void {
        if (!this.isDrawing) return;

        // 获取触摸点相对于画板的本地坐标
        const touchPos = event.getUILocation();
        const canvasPos = this.canvasUITransform.convertToNodeSpaceAR(new Vec3(touchPos.x, touchPos.y, 0));
        
        // 更新笔节点位置 - 转换为世界坐标
        if (this.penNode) {
            const worldPos = this.canvasUITransform.convertToWorldSpaceAR(new Vec3(canvasPos.x, canvasPos.y, 0));
            this.penNode.worldPosition = worldPos;
        }
        
        // 限制绘制范围
        const clampedPos = this.clampPositionToCanvas(canvasPos);
        let pointToRecord = clampedPos;
        
        if (this.smoothStroke && this.points.length > 0) {
            const lastPoint = this.points[this.points.length - 1];
            pointToRecord = new Vec3(
                lastPoint.x + (clampedPos.x - lastPoint.x) * this.smoothFactor,
                lastPoint.y + (clampedPos.y - lastPoint.y) * this.smoothFactor,
                0
            );
        }
        
        this.points.push(pointToRecord);

        // 记录原始点数据
        if (this.strokesData.length > 0) {
            const currentStroke = this.strokesData[this.strokesData.length - 1];
            currentStroke.points.push({
                x: pointToRecord.x,
                y: pointToRecord.y,
                timestamp: Date.now()
            });
        }
        
        const lastPoint = this.points[this.points.length - 2];
        const currentPoint = this.points[this.points.length - 1];
        
        // 绘制时应用偏移量
        const lastDrawPos = new Vec3(lastPoint.x + this.drawOffset.x, lastPoint.y + this.drawOffset.y, 0);
        const currentDrawPos = new Vec3(currentPoint.x + this.drawOffset.x, currentPoint.y + this.drawOffset.y, 0);
        
        // 根据笔刷类型绘制
        if (this.brushType === BrushType.虚线) {
            this.drawDashedLine(lastDrawPos.x, lastDrawPos.y, currentDrawPos.x, currentDrawPos.y);
        } else {
            this.graphics.moveTo(lastDrawPos.x, lastDrawPos.y);
            this.graphics.lineTo(currentDrawPos.x, currentDrawPos.y);
        }
        this.graphics.stroke();
        
        if (this.brushType !== BrushType.默认 && this.brushType !== BrushType.虚线 && this.shouldDrawBrush(currentDrawPos)) {
            this.drawBrush(currentDrawPos.x, currentDrawPos.y);
            this.graphics.fill();
        }
    }

    private onTouchEnd(): void {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        this.lastBrushPos = null;  // 重置上一次笔触位置
        
        // 完成当前笔画的数据记录
        if (this.strokesData.length > 0) {
            const currentStroke = this.strokesData[this.strokesData.length - 1];
            currentStroke.endTime = Date.now();
            currentStroke.duration = currentStroke.endTime - currentStroke.startTime;
        }
        
        // 增加笔画计数
        this.currentStrokes++;
        
        // 触发笔画完成回调
        if (this.onStrokeFinished) {
            this.onStrokeFinished();
        }
        
        // 检查是否达到最大笔画数
        if (this.maxStrokes !== -1 && this.currentStrokes >= this.maxStrokes) {
            // 触发最大笔画数事件
            EventHandler.emitEvents(this.maxStrokesEvents);
            
            // 如果设置了自动重置，延迟清除绘制内容
            if (this.autoResetWhenMax) {
                this.scheduleOnce(() => {
                    this.clearDrawing();
                }, this.autoResetDelay);
            }
        }
    }

    /**
     * 重置笔节点位置到画板中心对应的世界坐标
     */
    private resetPenPosition(): void {
        if (this.penNode) {
            // 将画板中心点转换为世界坐标
            const worldPos = this.canvasUITransform.convertToWorldSpaceAR(Vec3.ZERO);
            this.penNode.worldPosition = worldPos;
        }
    }

    /**
     * 获取所有笔画数据
     */
    public getStrokesData(): StrokeData[] {
        return this.strokesData;
    }

    /**
     * 清除绘制内容并重置状态
     */
    public clearDrawing(): void {
        this.graphics.clear();
        this.currentStrokes = 0;
        this.points = [];
        this.isDrawing = false;
        this.initGraphicsStyle();
        this.resetPenPosition(); // 重置笔节点位置
        this.strokesData = [];  // 清除笔画数据

        // 触发重置回调
        if (this.onReset) {
            this.onReset();
        }
    }

    /**
     * 获取剩余可绘制笔画数
     */
    public getRemainingStrokes(): number {
        return this.maxStrokes === -1 ? -1 : Math.max(0, this.maxStrokes - this.currentStrokes);
    }

    /**
     * 设置最大笔画数
     */
    public setMaxStrokes(count: number): void {
        this.maxStrokes = count;
        if (this.maxStrokes !== -1 && this.currentStrokes >= this.maxStrokes) {
            this.clearDrawing();
        }
    }

    /**
     * 立即重置画板
     */
    public resetImmediately(): void {
        // 取消可能正在进行的延迟重置
        this.unscheduleAllCallbacks();
        this.clearDrawing();
    }

    /**
     * 设置绘制模式
     */
    public setDrawMode(mode: DrawMode): void {
        if (this.drawMode === mode) return;

        // 移除旧的事件监听
        const oldNode = this.drawMode === DrawMode.拖动笔 ? this.penNode : this.canvasNode;
        oldNode.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        oldNode.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        oldNode.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        oldNode.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        this.drawMode = mode;

        // 添加新的事件监听
        const newNode = mode === DrawMode.拖动笔 ? this.penNode : this.canvasNode;
        newNode.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        newNode.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        newNode.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        newNode.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        // 重置笔节点位置
        this.resetPenPosition();
    }

    protected onDestroy(): void {
        // 移除事件监听
        const targetNode = this.drawMode === DrawMode.拖动笔 ? this.penNode : this.canvasNode;
        targetNode.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        targetNode.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        targetNode.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        targetNode.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        this.canvasNode.off(Node.EventType.SIZE_CHANGED, this.onCanvasSizeChanged, this);
    }
}