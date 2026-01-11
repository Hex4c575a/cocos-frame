import { _decorator, Component, Node, UITransform } from 'cc'; // 按需导入
const { ccclass } = _decorator;

/**
 * View基类
 * 提供由 ViewMgr 调用的标准生命周期方法。
 * 参数通过 onInit/onShow 方法传递，由子类负责接收和处理。
 * 提供节点映射功能，方便快速获取任意节点。
 */
@ccclass('ViewBase')
export abstract class ViewBase extends Component {
    //是否已初始化
    public _viewMgrInitialized: boolean = false;

    // 节点映射表
    protected _nodeMap: Map<string, Node> = new Map<string, Node>();

    /**
     * [由 ViewMgr 调用] 当视图首次被 ViewMgr 初始化时调用 (添加节点前)。
     * @param ...params 初始化参数，由 ViewMgr 从 showView 传入。
     * @description 子类重写此方法来接收初始参数，并进行一次性设置。
     */
    public onInit(...params: any[]): void {
        // 基类实现为空，节点映射已在 onLoad 中初始化
    }

    /**
     * [由 ViewMgr 调用] 当视图被 ViewMgr 显示时调用 (每次显示都会调用，添加节点后)。
     * @param ...params 显示时传递的参数，由 ViewMgr 从 showView 传入。
     * @description 子类重写此方法来接收参数，并执行每次显示时都需要进行的逻辑。
     */
    public onShow(...params: any[]): void {
    }

    /**
     * [由 ViewMgr 调用] 当视图被 ViewMgr 隐藏时调用。
     */
    public onHide(): void {
        // 基类实现为空
    }

    /**
     * [由 ViewMgr 调用] 当视图即将被 ViewMgr 销毁前调用。
     */
    public onDestroyView(): void {
    }

    /**
     * 创建节点映射（递归扫描所有子节点）
     * 外部调用时无需传参，内部递归用
     */
    public createNodeMap(node: Node = this.node): void {
        if (node === this.node) {
            this.clearNodeMap();
        }
        if (!node) return;
        this._nodeMap.set(node.name, node);
        for (const child of node.children) {
            this.createNodeMap(child);
        }
    }

    /**
     * 清理节点映射
     */
    public clearNodeMap(): void {
        this._nodeMap.clear();
    }

    /**
     * 获取指定名称的节点
     * @param nodeName 节点名称
     * @returns 返回找到的节点，如果未找到则返回 null
     */
    protected getNode(nodeName: string): Node | null {
        return this._nodeMap.get(nodeName) || null;
    }

    /**
     * 获取指定名称的组件
     * @param nodeName 节点名称
     * @param componentType 组件类型
     * @returns 返回找到的组件，如果未找到则返回 null
     */
    protected getNodeComponent<T extends Component>(nodeName: string, componentType: new () => T): T | null {
        const node = this.getNode(nodeName);
        return node ? node.getComponent(componentType) : null;
    }
}