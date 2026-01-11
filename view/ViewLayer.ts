import { director, Layers, UITransform, Widget, Node, Camera, Canvas, find, game, view } from "cc";
import { LayerConfigType, LayerType, ViewConfigType } from "./ViewDef";
import { frameLogger } from "../logger/LogService";
import { frame } from "../index";

/** 视图层 */
export class ViewLayer {
    public constructor(layerConfig: LayerConfigType) {
        this.initLayer(layerConfig);
    }
    private layerConfig: LayerConfigType;
    public layerMap: Map<string, Node> = new Map<string, Node>();

    /** 初始化层 */
    initLayer(layerConfig: LayerConfigType): void {
        this.layerConfig = layerConfig;
        this.createUILayer(this.layerConfig);
    }

    /** 创建UI层 */
    private createUILayer(layerConfig: LayerConfigType): void {
        let ViewRoot = this.createRootNode("$VIEW_ROOT$"); 
        if (!ViewRoot) {
            frameLogger.error("[ViewLayer] 创建视图根节点失败！");
            return;
        }

        Object.keys(layerConfig).forEach((key) => {
            let layer = this.createLayerNode(layerConfig[key], key);
            if (layerConfig[key].comp && !layer.getComponent(layerConfig[key].comp)) {
                layer.addComponent(layerConfig[key].comp);
            }
            ViewRoot.addChild(layer);
        });
    }

    /** 创建根节点 */
    private createRootNode(NodeName: string): Node | null {
        const frameRoot = frame.frameRoot;
        if (!frameRoot) {
            frameLogger.error("[ViewLayer] 无法获取框架根节点 (GameFramework)！视图根节点创建失败。");
            return null;
        }

        let viewSize = view.getDesignResolutionSize();
        let layerRoot = new Node(NodeName);
        layerRoot.layer = Layers.Enum.UI_2D;
        layerRoot.addComponent(UITransform).setContentSize(viewSize);
        let widget = layerRoot.addComponent(Widget);
        widget.isAlignLeft = true;
        widget.isAlignRight = true;
        widget.isAlignTop = true;
        widget.isAlignBottom = true;
        this.layerMap.set(NodeName, layerRoot);
        this.createCamera("ViewCamera", layerRoot);
        
        layerRoot.parent = frameRoot;
        
        return layerRoot;
    }

    /** 创建层节点 */
    private createLayerNode(layerConfig: LayerType, NodeName: string): Node {
        let viewSize = view.getDesignResolutionSize();
        let layerNode = new Node(NodeName);
        layerNode.layer = Layers.Enum.UI_2D;
        layerNode.addComponent(UITransform).setContentSize(viewSize);
        
        layerNode.setSiblingIndex(layerConfig.zIndex);

        let widget = layerNode.addComponent(Widget);
        widget.isAlignLeft = true;
        widget.isAlignRight = true;
        widget.isAlignTop = true;
        widget.isAlignBottom = true;
        this.layerMap.set(NodeName, layerNode);
        return layerNode;
    }

    /** 创建相机 */
    private createCamera(Name: string, parent: Node): void {
        let CanvasNode = new Node(Name);
        CanvasNode.layer = Layers.Enum.UI_2D;
        let camera = CanvasNode.addComponent(Camera);
        camera.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
        camera.visibility = Layers.Enum.UI_2D | Layers.Enum.UI_3D;
        camera.priority = 65535;
        camera.projection = Camera.ProjectionType.ORTHO;
        parent.addComponent(Canvas).cameraComponent = camera;
        CanvasNode.parent = parent;
    }
}


