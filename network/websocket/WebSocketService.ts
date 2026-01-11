
import { WebSocketClient } from "./WebSocketClient";
import { ServiceProtoFace } from "./WebSocketDef";

export class WebSocketService {
    /**单例模式 */
    private static _instance: WebSocketService;
    private constructor() { }
    static get ins() {
        return this._instance || (this._instance = new WebSocketService());
    }




    /**
     * 创建一个websocket连接
     */
    public createClient(ServiceProto: ServiceProtoFace) {
        return new WebSocketClient(ServiceProto);
    }

}






