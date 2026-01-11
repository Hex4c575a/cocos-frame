import { _decorator, Component, Node, UITransform, Vec3, Size, Widget, view } from 'cc';
const { ccclass } = _decorator;

/** 节点工具类 */
@ccclass('NodeTool')
export class NodeTool extends Component {
    private constructor() { super(); }

    /** 获取节点的世界坐标 */
    public static getWorldPosition(node: Node): Vec3 {
        return node.getWorldPosition();
    }

    /** 设置节点的世界坐标 */
    public static setWorldPosition(node: Node, pos: Vec3): void {
        node.setWorldPosition(pos);
    }

    /** 获取节点的本地坐标 */
    public static getLocalPosition(node: Node): Vec3 {
        return node.getPosition();
    }

    /** 设置节点的本地坐标 */
    public static setLocalPosition(node: Node, pos: Vec3): void {
        node.setPosition(pos);
    }

    /** 获取节点的大小 */
    public static getNodeSize(node: Node): Size {
        const uiTransform = node.getComponent(UITransform);
        if (uiTransform) {
            return uiTransform.contentSize;
        }
        return new Size(0, 0);
    }

    /** 设置节点的大小 */
    public static setNodeSize(node: Node, size: Size): void {
        const uiTransform = node.getComponent(UITransform);
        if (uiTransform) {
            uiTransform.setContentSize(size);
        }
    }

    /** 设置节点的宽度 */
    public static setNodeWidth(node: Node, width: number): void {
        const uiTransform = node.getComponent(UITransform);
        if (uiTransform) {
            uiTransform.width = width;
        }
    }

    /** 设置节点的高度 */
    public static setNodeHeight(node: Node, height: number): void {
        const uiTransform = node.getComponent(UITransform);
        if (uiTransform) {
            uiTransform.height = height;
        }
    }

    /** 获取节点在父节点中的索引 */
    public static getSiblingIndex(node: Node): number {
        return node.getSiblingIndex();
    }

    /** 设置节点在父节点中的索引 */
    public static setSiblingIndex(node: Node, index: number): void {
        node.setSiblingIndex(index);
    }

    /** 将节点移动到同级最前面 */
    public static moveToFront(node: Node): void {
        if (node.parent) {
            node.setSiblingIndex(node.parent.children.length - 1);
        }
    }

    /** 将节点移动到同级最后面 */
    public static moveToBack(node: Node): void {
        node.setSiblingIndex(0);
    }

    /** 获取节点相对于另一个节点的本地坐标 */
    public static getPositionRelativeTo(node: Node, relativeTo: Node): Vec3 {
        const worldPos = node.getWorldPosition();
        return relativeTo.inverseTransformPoint(new Vec3(), worldPos);
    }

    /** 将节点对齐到屏幕边缘 */
    public static alignToScreen(node: Node, alignType: 'top' | 'bottom' | 'left' | 'right' | 'center', offset: number = 0): void {
        const widget = node.getComponent(Widget) || node.addComponent(Widget);
        
        widget.isAlignLeft = false;
        widget.isAlignRight = false;
        widget.isAlignTop = false;
        widget.isAlignBottom = false;
        widget.isAlignHorizontalCenter = false;
        widget.isAlignVerticalCenter = false;
        
        switch (alignType) {
            case 'top':
                widget.isAlignTop = true;
                widget.top = offset;
                break;
            case 'bottom':
                widget.isAlignBottom = true;
                widget.bottom = offset;
                break;
            case 'left':
                widget.isAlignLeft = true;
                widget.left = offset;
                break;
            case 'right':
                widget.isAlignRight = true;
                widget.right = offset;
                break;
            case 'center':
                widget.isAlignHorizontalCenter = true;
                widget.isAlignVerticalCenter = true;
                widget.horizontalCenter = offset;
                widget.verticalCenter = offset;
                break;
        }
        
        widget.updateAlignment();
    }

    /** 递归设置节点及其子节点的激活状态 */
    public static setActiveRecursively(node: Node, active: boolean): void {
        node.active = active;
        node.children.forEach(child => {
            this.setActiveRecursively(child, active);
        });
    }
}
