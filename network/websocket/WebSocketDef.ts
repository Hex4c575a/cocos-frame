/**
 * 约束: 服务配置 -> 仅供ws模块内部使用
 */
//#region 服务配置接口
export interface ServiceProtoFace {
    /**
     * 服务器地址
     */
    server: string,
    /** 
     * 心跳包
     */
    heartBeat?: number,
    /**
     * 是否打印接受的消息
     */
    log?: boolean,
    /*
     *重连配置
     */
    reconnect?: ReconnectConfig,
    /**
     * 消息格式设置，可以是以下类型:
     * - 数组: [msgIdIndex, msgDataIndex] 数组格式位置，例如 [0, 1]
     * - 对象: {field1: 'msgId', field2: 'data'} JSON对象字段映射，例如 {cmd: 'msgId', params: 'data'}
     * - 格式化器: 包含format和parse函数的对象
     * - 函数: 返回一个MessageFormatter对象
     * - 不设置: 使用默认格式 { type: msgId, data: msg }
     */
    msgFormat?: string | number[] | Record<string, string> | (() => MessageFormatter) | MessageFormatter
}

/**
 * 消息格式化器接口 - 定义消息的序列化和反序列化方式
 */
export interface MessageFormatter {
    /**
     * 格式化消息，将消息ID和消息内容转换为发送格式
     * @param msgId 消息ID
     * @param msg 消息内容
     * @returns 格式化后的字符串
     */
    format: (msgId: string, msg: any) => string;

    /**
     * 解析消息，将接收到的字符串解析为消息ID和消息内容
     * @param data 接收到的字符串
     * @returns 解析后的消息对象，如果解析失败则返回null
     */
    parse: (data: string) => { msgId: string, msg: any } | null;
}


/**
 * 约束: ws消息发送 -> 仅供ws模块内部使用
 */
//#region  消息接口
export interface MsgSendFace {  //消息格式

}




/**
 * 约束: ws消息接收枚举 -> 仅供ws模块内部使用
 */
export enum MsgEnum {
    /**
     * 广播
     */
    BROADCAST = "BROADCAST",
    /**
     * 心跳
     */
    HEART = "HEART",
    /**
     * 登录
     */
    LOGIN = "LOGIN",
    /**
     * 退出
     */
}



/*
 * 重连配置
 */
export interface ReconnectConfig {
    /**
     * 重连延迟
     */
    delay?: number,
    /*
     *重连次数 -1 为无限重连 , 0 | 不配置为不重连 , 其他为重连次数
     */  
    attempts?: number,
}

