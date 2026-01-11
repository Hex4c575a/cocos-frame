/**
 * 约束：Http服务协议 -> 仅供http模块内部使用
 */
//#region 服务配置接口
export interface ServiceProtoFace {
    /**
     * 服务器地址
     */
    server: string,

    /** 
     * 是否开启日志
     */
    log?: boolean,
}




/**
 * 约束：http请求协议 -> 仅供http模块内部使用
 */
export interface HttpConfigFace {
    /**
     * 请求参数
     */
    body?: any,
    /**
     * 请求头
     */
    headers?: RequestInit['headers'],
    /**
     * 请求方法
     */
    method?: RequestInit['method'],
    /**
     * 请求超时时间
     */
}

