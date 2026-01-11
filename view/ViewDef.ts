/**
 * View层配置 :仅供View模块内部使用
 */
export type LayerConfigType = {
    [Layer: string]: LayerType;
}



/**
 * View配置 :仅供View模块内部使用
 */
export type ViewConfigType = {
    //VIEW_ID
    [VIEW_ID: string]: ViewType;
}

/**
 * View定义 :仅供View模块内部使用
 */
export type ViewType = {
    layer: string | number; //View层
    /*  name: string; //View名称 */
    bundle: string; //View资源包
    resPath: string; //View资源路径
    comp: string; //View组件
    zIndex: number; //View层级
}


/**
 * View层定义 :仅供View模块内部使用
 */
export type LayerType = {
    comp?: string; //层组件
    zIndex: number; //层层级
}

