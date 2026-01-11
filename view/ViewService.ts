import { director, instantiate, Layers, Node, Prefab, UITransform, Widget, assetManager, AssetManager } from "cc";
import { ViewConfigType, LayerConfigType, ViewType } from "./ViewDef";
import { ViewAdaptation } from "./ViewAdaptation";
import { ViewLayer } from "./ViewLayer";
import { ViewBase } from "./ViewBase";
import { frameLogger } from "../logger/LogService";


/** 视图服务 */
export class ViewService {
    private static _instance: ViewService;
    private constructor() { };
    public static get ins() { return this._instance || (this._instance = new this()); }


    public viewRegistry: Map<string, Node> = new Map<string, Node>();
    private viewConfigs: ViewConfigType = {}; // 初始化为空对象，避免未定义错误
    private uiLayer: ViewLayer;
    private screenAdapter: ViewAdaptation;
    private loadingQueue: Set<string> = new Set<string>(); // 添加一个 Set 来跟踪正在加载的视图




    /** 注册层级 */
    public registerLayer(layerConfig: LayerConfigType) {
        if (this.uiLayer) { return frameLogger.error("View层已初始化,禁止重复初始化") };
        this.uiLayer = new ViewLayer(layerConfig); //View层

        this.screenAdapter = new ViewAdaptation(); // View适配
    }




    /** 注册视图 */
    public async registerViews(viewConfig: ViewConfigType) { // 移除 '?' 使其成为必需参数
        if (!this.uiLayer) { // 检查 ViewLayer 是否初始化
            frameLogger.error("请先初始化 View 层 (registerLayer)");
            return;
        }

        // 合并新的配置到现有配置中 (会覆盖同名 key 的旧配置)
        Object.assign(this.viewConfigs, viewConfig);

        // 仅在 viewConfig 存在时打印注册的 key (这个检查依然有用，防止传入空对象 {})
        if (viewConfig && Object.keys(viewConfig).length > 0) { // 优化检查，确保对象不为空
        } else {
            frameLogger.warn("[ViewService] registerViews: 传入的 viewConfig 是一个空对象 {}，没有注册任何视图。");
        }
    }



    /** 显示视图 */
    public async showView(VIEW_ID: string, ...params: any[]): Promise<Node | null> {
        if (!this.viewConfigs?.[VIEW_ID]) {
            frameLogger.error(`[ViewService] showView: 未找到视图配置 ${VIEW_ID}`);
            return null;
        }

        // 如果视图正在加载中，等待加载完成
        if (this.loadingQueue.has(VIEW_ID)) {
            // 等待直到视图加载完成
            while (this.loadingQueue.has(VIEW_ID)) {
                await new Promise(resolve => setTimeout(resolve, 50));
            }
            // 重新获取节点
            const node = this.viewRegistry.get(VIEW_ID);
            if (node && node.isValid) {
                const viewConfig = this.viewConfigs[VIEW_ID];
                const component = node.getComponent(viewConfig.comp) as ViewBase;
                if (component instanceof ViewBase) {
                    component.onShow(...params);
                }
                return node;
            }
        }

        const viewConfig = this.viewConfigs[VIEW_ID];
        let node = this.viewRegistry.get(VIEW_ID);

        const handleNodeDisplay = (targetNode: Node, isFirstShow: boolean) => {
            const component = targetNode.getComponent(viewConfig.comp) as ViewBase & { _ViewServiceInitialized?: boolean };
            if (!(component instanceof ViewBase)) {
                frameLogger.error(`[ViewService] 视图 ${VIEW_ID} 节点上的组件不是 ViewBase 类型。`);
                return;
            }

            try {
                if (isFirstShow && (component._ViewServiceInitialized === undefined || !component._ViewServiceInitialized)) {
                    component.onInit(...params);
                    component._ViewServiceInitialized = true;
                }

                if (!targetNode.active) {
                    targetNode.active = true;
                    component.onShow(...params);
                } else {
                    component.onShow(...params);
                }
            } catch (e) {
                const lifecycle = (isFirstShow && !component._ViewServiceInitialized) ? 'onInit' : 'onShow';
                frameLogger.error(`[ViewService] 对视图 ${VIEW_ID} 执行 ${lifecycle} 时出错:`, e);
            }
        };

        if (node && node.isValid) {
            if (!node.parent) {
                let layerNode = this.uiLayer.layerMap.get(viewConfig.layer as string);
                if (!layerNode || !layerNode.isValid) {
                    frameLogger.error(`[ViewService] showView: 未找到或无效的层级节点，层级枚举: ${viewConfig.layer}`);
                    return null;
                }
                layerNode.addChild(node);
                node.getComponent(UITransform).priority = viewConfig.zIndex ?? 0;
                handleNodeDisplay(node, true);
            } else {
                const comp = node.getComponent(viewConfig.comp) as ViewBase & { _ViewServiceInitialized?: boolean };
                const isTrulyFirstShow = comp ? (comp._ViewServiceInitialized === undefined || !comp._ViewServiceInitialized) : false;
                handleNodeDisplay(node, isTrulyFirstShow);
            }
            return node;
        }

        if (node && !node.isValid) {
            this.viewRegistry.delete(VIEW_ID);
            frameLogger.warn(`[ViewService] showView: 视图 ${VIEW_ID} 的缓存节点无效，将重新加载。`);
        }

        this.loadingQueue.add(VIEW_ID);
        try {
            const newNode = await this.loadViewAsset(VIEW_ID, params);
            if (newNode && newNode.isValid) {
                handleNodeDisplay(newNode, true);
                return newNode;
            } else {
                frameLogger.error(`[ViewService] showView: 加载视图 ${VIEW_ID} 失败或返回无效节点。`);
                return null;
            }
        } catch (err) {
            frameLogger.error(`[ViewService] showView: 加载视图 ${VIEW_ID} 时发生异常:`, err);
            return null;
        } finally {
            this.loadingQueue.delete(VIEW_ID);
        }
    }




    /** 隐藏视图 */
    public hideView(VIEW_ID: string) {
        const node = this.viewRegistry.get(VIEW_ID);
        if (node && node.isValid && node.active) {
            const viewConfig = this.viewConfigs[VIEW_ID];
            if (!viewConfig) {
                frameLogger.error(`[ViewService] hideView: 未找到视图 ${VIEW_ID} 的配置`);
                return;
            }
            // @ts-ignore
            const component = node.getComponent(viewConfig.comp) as ViewBase;
            if (component instanceof ViewBase) {
                try { component.onHide(); } catch (e) { frameLogger.error(`[ViewService] 对视图 ${VIEW_ID} 执行 onHide 时出错:`, e); }
            }
            node.active = false;
        }
    }




    /** 销毁视图 */
    public destroyView(VIEW_ID: string) {
        const node = this.viewRegistry.get(VIEW_ID);
        if (node) {
            const viewConfig = this.viewConfigs?.[VIEW_ID];
            if (node.isValid) {
                if (viewConfig) {
                    // @ts-ignore
                    const component = node.getComponent(viewConfig.comp) as ViewBase;
                    if (component instanceof ViewBase) {
                        try { component.onDestroyView(); } catch (e) { frameLogger.error(`[ViewService] 对视图 ${VIEW_ID} 执行 onDestroyView 时出错:`, e); }
                    }
                }
                node.destroy();
            }
            this.viewRegistry.delete(VIEW_ID);
        }
    }




    /** 获取视图 */
    public getView(VIEW_ID: string): Node | null {
        const node = this.viewRegistry.get(VIEW_ID);
        return (node && node.isValid) ? node : null;
    }




    /** 销毁所有视图 */
    public destroyAllView() {
        const viewIds = Array.from(this.viewRegistry.keys());
        viewIds.forEach((viewId) => {
            this.destroyView(viewId);
        });
        this.viewRegistry.clear();
    }

    /** 批量隐藏 */
    public hideViews(excludeViewIds?: string[]) {
        const viewIds = Array.from(this.viewRegistry.keys());
        viewIds.forEach((viewId) => {
            if (!excludeViewIds || excludeViewIds.indexOf(viewId) === -1) {
                this.hideView(viewId);
            }
        });
    }




    /** 清理Bundle视图 */
    public clearViewsByBundle(bundleName: string): void {
        if (!bundleName) return;
        const viewsToDestroy: string[] = [];
        for (const viewId in this.viewConfigs) {
            if (Object.prototype.hasOwnProperty.call(this.viewConfigs, viewId)) {
                if (this.viewConfigs[viewId]?.bundle === bundleName) {
                    viewsToDestroy.push(viewId);
                }
            }
        }

        if (viewsToDestroy.length > 0) {
            viewsToDestroy.forEach(viewId => {
                this.destroyView(viewId);
            });
        } else {
            frameLogger.error(`[ViewService] 未找到 Bundle ${bundleName} 下需要清理的视图。`);
        }
    }




    /** 加载视图资源 */
    private loadViewAsset(VIEW_ID: string, param: any): Promise<Node | null> {
        if (!this.viewConfigs?.[VIEW_ID]) {
            frameLogger.error(`[ViewService] _loadView: 未找到视图 ${VIEW_ID} 的配置。`);
            return Promise.resolve(null);
        }
        const viewConfig = this.viewConfigs[VIEW_ID];

        return new Promise((resolve, reject) => {
            try {
                this.findBundle(viewConfig.bundle, async (bundle) => {
                    try {
                        const node = await this.loadPrefab(bundle, viewConfig, param, VIEW_ID);

                        if (node && node.isValid) {
                            let layerNode = this.uiLayer.layerMap.get(viewConfig.layer as string);
                            if (!layerNode || !layerNode.isValid) {
                                frameLogger.error(`[ViewService] _loadView: 未找到或无效的层级节点，层级枚举: ${viewConfig.layer}`);
                                node.destroy();
                                resolve(null);
                                return;
                            }
                            layerNode.addChild(node);
                            node.getComponent(UITransform).priority = viewConfig.zIndex ?? 0;
                            this.viewRegistry.set(VIEW_ID, node);
                            resolve(node);
                        } else {
                            frameLogger.error(`[ViewService] _loadView: _loadPrefabAndInitialize 返回了 null 或无效节点`);
                            resolve(null);
                        }
                    } catch (initError) {
                        frameLogger.error(`[ViewService] _loadView: 初始化视图 ${VIEW_ID} 时发生异常:`, initError);
                        resolve(null);
                    }
                }, (bundleError) => {
                    frameLogger.error(`[ViewService] _loadView: 加载 Bundle ${viewConfig.bundle} 失败:`, bundleError);
                    resolve(null);
                });
            } catch (error) {
                frameLogger.error(`[ViewService] _loadView: 为 ${VIEW_ID} 查找 Bundle 或执行加载时出错:`, error);
                resolve(null);
            }
        });
    }


    /** 加载并初始化 */
    private loadAndInitView(VIEW_ID: string, ...params: any[]): Promise<Node | null> {
        if (!this.viewConfigs?.[VIEW_ID]) {
            frameLogger.error(`[ViewService] _loadAndInitializeView: 未找到视图 ${VIEW_ID} 的配置。`);
            return Promise.reject(new Error(`未找到视图 ${VIEW_ID} 的配置`));
        }
        const viewConfig = this.viewConfigs[VIEW_ID];

        return new Promise((resolve, reject) => {
            try {
                this.findBundle(viewConfig.bundle, (bundle) => {
                    this.loadPrefab(bundle, viewConfig, params, VIEW_ID)
                        .then(node => resolve(node))
                        .catch(reject);
                }, reject);
            } catch (error) {
                frameLogger.error(`[ViewService] 为 ${VIEW_ID} 预加载 Bundle 或执行初始化时出错:`, error);
                reject(error);
            }
        });
    }


    /** 查找Bundle */
    private findBundle(bundleName: string, onSuccess: (bundle: AssetManager.Bundle) => void, onError: (reason?: any) => void) {
        let bundle = assetManager.getBundle(bundleName);
        if (!bundle) {
            assetManager.loadBundle(bundleName, (err, loadedBundle) => {
                if (err || !loadedBundle) {
                    frameLogger.error(`[ViewService] Bundle ${bundleName} 加载失败:`, err);
                    onError(new Error(`Bundle ${bundleName} 加载失败: ${err?.message || '未知错误'}`));
                    return;
                }
                onSuccess(loadedBundle);
            });
        } else {
            onSuccess(bundle);
        }
    }


    /** 加载预制体 */
    private loadPrefab(
        bundle: AssetManager.Bundle,
        viewConfig: ViewType,
        params: any[],
        viewId: string
    ): Promise<Node | null> {
        return new Promise((resolve, reject) => {
            bundle.load(viewConfig.resPath, Prefab, (err, prefab) => {
                if (err || !prefab) {
                    frameLogger.error(`[ViewService] Prefab ${viewConfig.resPath} 在 Bundle ${bundle.name} 中加载失败:`, err);
                    resolve(null);
                    return;
                }
                let node: Node | null = null;
                try {
                    node = instantiate(prefab);

                    // @ts-ignore
                    let component = node.getComponent(viewConfig.comp) as ViewBase;
                    if (!component) {
                        // @ts-ignore
                        component = node.addComponent(viewConfig.comp) as ViewBase;
                        // @ts-ignore
                        if (component) component._ViewServiceInitialized = false;
                    } else {
                        // @ts-ignore
                        if (component._ViewServiceInitialized === undefined) component._ViewServiceInitialized = false;
                    }

                    if (!(component instanceof ViewBase)) {
                        // @ts-ignore
                        const compName = viewConfig.comp?.name || viewConfig.comp || 'UnknownComponent';
                        frameLogger.error(`[ViewService] Prefab ${viewConfig.resPath} 上的组件 "${compName}" 未继承自 ViewBase 或无法添加。`);
                        node?.destroy();
                        resolve(null);
                        return;
                    }

                    resolve(node);

                } catch (error) {
                    frameLogger.error(`[ViewService] 实例化或初始化 Prefab ${viewConfig.resPath} (视图 ${viewId}) 时出错:`, error);
                    node?.destroy();
                    resolve(null);
                }
            });
        });
    }

    /** 预加载视图 */
    public async preloadView(VIEW_ID: string, ...params: any[]): Promise<Node | null> {
        if (!this.viewConfigs?.[VIEW_ID]) {
            frameLogger.error(`[ViewService] preloadView: 未找到视图配置 ${VIEW_ID}`);
            return null;
        }

        const existingNode = this.viewRegistry.get(VIEW_ID);
        if (existingNode && existingNode.isValid) {
            return existingNode;
        }
        if (this.loadingQueue.has(VIEW_ID)) {
            return null;
        }

        // 标记为正在加载
        this.loadingQueue.add(VIEW_ID);

        try {
            const node = await this.loadAndInitView(VIEW_ID, ...params);
            if (node && node.isValid) {
                this.viewRegistry.set(VIEW_ID, node);
                return node;
            } else {
                frameLogger.error(`[ViewService] preloadView: 视图 ${VIEW_ID} 预加载失败或返回无效节点。`);
                if (this.viewRegistry.get(VIEW_ID) === node) {
                    this.viewRegistry.delete(VIEW_ID);
                }
                return null;
            }
        } catch (error) {
            frameLogger.error(`[ViewService] preloadView: 预加载视图 ${VIEW_ID} 时发生异常:`, error);
            return null;
        } finally {
            // 移除正在加载标记
            this.loadingQueue.delete(VIEW_ID);
        }
    }

    /**
     * @description 批量显示视图，支持多个参数
     * @param excludeViewIds 可选，指定不需要显示的视图ID数组
     * @param ...params 传递给每个视图的参数，可以传多个
     */
    public async showViews(excludeViewIds?: string[], ...params: any[]) {
        const viewIds = Array.from(this.viewRegistry.keys());
        for (const viewId of viewIds) {
            if (!excludeViewIds || excludeViewIds.indexOf(viewId) === -1) {
                await this.showView(viewId, ...params);
            }
        }
    }

    /**
     * @description 批量预加载视图（并发加载所有viewId，并在每个view加载完成时调用onProgress回调）
     * @param viewIds 视图ID数组
     * @param onProgress 可选的进度回调函数 (loadedCount: number, totalCount: number, currentViewId: string | null) => void
     *                   currentViewId 为 null 表示所有加载完成或开始前。
     * @returns Promise<void>
     */
    public async preloadViews(
        viewIds: string[],
        onProgress?: (loadedCount: number, totalCount: number, currentViewId: string | null) => void,
    ): Promise<void> {
        const totalCount = viewIds.length;
        let loadedCount = 0;

        if (onProgress) {
            onProgress(loadedCount, totalCount, null);
        }

        await Promise.all(
            viewIds.map(async (viewId) => {
                await this.preloadView(viewId);
                loadedCount++;
                if (onProgress) {
                    onProgress(loadedCount, totalCount, viewId);
                }
            })
        );
    }
}





