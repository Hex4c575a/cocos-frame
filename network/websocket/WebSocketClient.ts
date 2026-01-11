import EventService from "../../event/EventService";
import { ServiceProtoFace, MessageFormatter } from "./WebSocketDef";
import { MessageFormatters, getMessageFormatter } from "./MessageFormatters";
import { frameLogger } from "../../logger/LogService";

export class WebSocketClient {

    public constructor(ServiceProto: ServiceProtoFace) {
        this.serviceConfig = ServiceProto;
        
        if (ServiceProto.msgFormat) {
            this.initFormatter(ServiceProto.msgFormat);
        } else {
            this.messageFormatter = MessageFormatters.default;
        }
    }

    private serviceConfig: ServiceProtoFace;
    private socket: WebSocket;
    private heartbeatTimer: number;
    private messageFormatter: MessageFormatter;
    
    private reconnectCount = 0;
    private reconnecting = false;

    /** 初始化格式化器 */
    private initFormatter(format: any) {
        if (typeof format === 'string') {
            this.messageFormatter = getMessageFormatter(format);
            return;
        }
        
        if (Array.isArray(format) && format.length >= 2) {
            this.messageFormatter = {
                format: (msgId: string, msg: any) => {
                    const arr = [];
                    const maxIndex = Math.max(format[0], format[1]);
                    for (let i = 0; i <= maxIndex; i++) {
                        arr.push(null);
                    }
                    arr[format[0]] = msgId;
                    arr[format[1]] = msg;
                    return JSON.stringify(arr);
                },
                parse: (data: string) => {
                    try {
                        const parsed = JSON.parse(data);
                        if (Array.isArray(parsed) && 
                            typeof parsed[format[0]] === 'string' && 
                            parsed.length > format[1]) {
                            return {
                                msgId: parsed[format[0]],
                                msg: parsed[format[1]]
                            };
                        }
                        return null;
                    } catch (error) {
                        return null;
                    }
                }
            };
            return;
        }
        
        if (typeof format === 'object' && format !== null) {
            if ('format' in format && 'parse' in format && 
                typeof format.format === 'function' && 
                typeof format.parse === 'function') {
                this.messageFormatter = format as MessageFormatter;
                return;
            }
            
            const keys = Object.keys(format);
            if (keys.length === 2 && typeof format[keys[0]] === 'string' && typeof format[keys[1]] === 'string') {
                this.messageFormatter = {
                    format: (msgId: string, msg: any) => {
                        const data = {};
                        data[keys[0]] = msgId;
                        data[keys[1]] = msg;
                        return JSON.stringify(data);
                    },
                    parse: (data: string) => {
                        try {
                            const parsed = JSON.parse(data);
                            if (typeof parsed[keys[0]] === 'string' && keys[1] in parsed) {
                                return {
                                    msgId: parsed[keys[0]],
                                    msg: parsed[keys[1]]
                                };
                            }
                            return null;
                        } catch (error) {
                            return null;
                        }
                    }
                };
                return;
            }
        }
        
        if (typeof format === 'function') {
            try {
                const formatter = format();
                if (formatter && typeof formatter.format === 'function' && typeof formatter.parse === 'function') {
                    this.messageFormatter = formatter;
                    return;
                }
            } catch (error) {
                frameLogger.error('获取消息格式化器失败:', error);
            }
        }
        
        frameLogger.warn('无法识别的格式类型，使用默认格式:', format);
        this.messageFormatter = MessageFormatters.default;
    }

    /** 设置格式化器 */
    public setMessageFormatter(formatter: MessageFormatter) {
        this.messageFormatter = formatter;
    }

    /** 设置消息格式 */
    public setMessageFormat(formatName: string) {
        this.messageFormatter = getMessageFormatter(formatName);
    }

    /** JSON格式快捷设置 */
    public useJsonFormat(msgIdField: string, msgDataField: string) {
        this.messageFormatter = {
            format: (msgId: string, msg: any) => {
                const data = {};
                data[msgIdField] = msgId;
                data[msgDataField] = msg;
                return JSON.stringify(data);
            },
            parse: (data: string) => {
                try {
                    const parsed = JSON.parse(data);
                    if (typeof parsed[msgIdField] === 'string' && msgDataField in parsed) {
                        return {
                            msgId: parsed[msgIdField],
                            msg: parsed[msgDataField]
                        };
                    }
                    return null;
                } catch (error) {
                    frameLogger.error("消息解析错误:", error);
                    return null;
                }
            }
        };
    }

    /** 数组格式快捷设置 */
    public useArrayFormat(msgIdIndex: number, msgDataIndex: number) {
        this.messageFormatter = {
            format: (msgId: string, msg: any) => {
                const arr = [];
                const maxIndex = Math.max(msgIdIndex, msgDataIndex);
                for (let i = 0; i <= maxIndex; i++) {
                    arr.push(null);
                }
                arr[msgIdIndex] = msgId;
                arr[msgDataIndex] = msg;
                return JSON.stringify(arr);
            },
            parse: (data: string) => {
                try {
                    const parsed = JSON.parse(data);
                    if (Array.isArray(parsed) && 
                        typeof parsed[msgIdIndex] === 'string' && 
                        parsed.length > msgDataIndex) {
                        return {
                            msgId: parsed[msgIdIndex],
                            msg: parsed[msgDataIndex]
                        };
                    }
                    return null;
                } catch (error) {
                    frameLogger.error("消息解析错误:", error);
                    return null;
                }
            }
        };
    }

    /** 启动连接 */
    public async connect(ServiceProtoFace: ServiceProtoFace = this.serviceConfig): Promise<WebSocketClient> {
        return new Promise((resolve, reject) => {
            try {
                this.serviceConfig = ServiceProtoFace;
                this.socket = new WebSocket(ServiceProtoFace.server);
                this.socket.onopen = () => {
                    if (this.socket.readyState === WebSocket.OPEN) {
                        this.reconnectCount = 0;
                        this.reconnecting = false;
                        this.handleOpen();
                        resolve(this);
                    }
                };
                this.socket.onmessage = this.handleMessage.bind(this);
                this.socket.onclose = (event) => {
                    this.handleClose(event);
                    this._tryReconnect();
                };
                this.socket.onerror = (error) => {
                    this.handleError(error);
                    reject(error);
                };
                this.serviceConfig.heartBeat ? this.startHeartbeat() : null;
            } catch (error) {
                reject(error);
            }
        });
    }

    /** 连接成功 */
    private handleOpen() {
        frameLogger.success("连接成功", this.serviceConfig.server);
    }

    /** 连接失败 */
    private handleError(error: Event) {
        frameLogger.error("WebSocket连接失败", this.serviceConfig.server, error);
    }

    /** 连接关闭 */
    private handleClose(event: CloseEvent) {
        frameLogger.error("WebSocket连接关闭", this.serviceConfig.server, event.code, event.reason);
        this.stopHeartbeat();
    }

    /** 监听消息 */
    private handleMessage(msg: MessageEvent) {
        const result = this.messageFormatter.parse(msg.data);
        if (result) {
            EventService.ins.emit(result.msgId, result.msg);
            this.serviceConfig.log && frameLogger.log("WS_MSG/收到消息", { event_type: result.msgId, data: result.msg });
        } else {
            frameLogger.warn("收到无效消息格式:", msg.data);
        }
    }

    /** 心跳包 */
    private startHeartbeat() {
        this.heartbeatTimer = setInterval(() => {
            this.socket.send(this.messageFormatter.format("心跳检测", null));
        }, this.serviceConfig.heartBeat);
    }

    /** 尝试重连 */
    private async _tryReconnect() {
        if (this.reconnecting) {
            return;
        }

        const reconnectConfig = this.serviceConfig.reconnect;
        const maxAttempts = reconnectConfig?.attempts;
        const delay = reconnectConfig?.delay ?? 3000;

        if (maxAttempts === undefined || maxAttempts === 0) {
            return;
        }

        if (maxAttempts !== -1 && this.reconnectCount >= maxAttempts) {
            frameLogger.warn(`已达到最大重连次数 ${maxAttempts}`);
            return;
        }

        this.reconnecting = true;
        this.reconnectCount++;

        frameLogger.warn(`尝试重连 (${this.reconnectCount}/${maxAttempts === -1 ? '∞' : maxAttempts})...`);

        await new Promise(resolve => setTimeout(resolve, delay));

        try {
            await this.connect();
        } catch (error) {
            frameLogger.error("重连失败:", error);
            this.reconnecting = false;
        }
    }

    /** 清除心跳 */
    private stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }

    /** 发送消息 */
    public sendMsg(msgId: string, msg: any) {
        if (this.socket.readyState === WebSocket.OPEN) {
            try {
                this.socket.send(this.messageFormatter.format(msgId, msg));
            } catch (error) {
                frameLogger.error("发送消息失败:", error);
            }
        } else {
            frameLogger.warn("WebSocket未连接，无法发送消息");
        }
    }

    /** 监听消息 */
    public listenMsg(msgId: string, callback: (msg) => void, target?: any) {
        EventService.ins.on(msgId, (msg) => { callback(msg) }, target);
    }

    /** 监听消息一次 */
    public listenMsgOnce(msgId: string, callback: (msg) => void, target?: any) {
        EventService.ins.once(msgId, (msg) => { callback(msg) }, target);
    }

    /** 移除消息监听 */
    public removeMsgListener(msgId: string, callback: (msg) => void, target?: any) {
        EventService.ins.off(msgId, callback, target);
    }

    /** 移除所有监听 */
    public removeAllMsgListener(target?: any) {
        EventService.ins.offAll(target);
    }

    /** 关闭连接 */
    public close() {
        this.stopHeartbeat();
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this.reconnecting = false;
        this.reconnectCount = 0;
    }

}


