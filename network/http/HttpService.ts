
import { HttpClient } from "./HttpClient";
import { ServiceProtoFace } from "./HttpDef";


export class HttpService {
    /**单例模式 */
    private static _instance: HttpService;
    private constructor() { }
    static get ins() { return this._instance || (this._instance = new HttpService()); }


    /**
     * 创建Http客户端
     */
    createClient(ServiceProto: ServiceProtoFace) {
        return new HttpClient(ServiceProto);
    }
}


