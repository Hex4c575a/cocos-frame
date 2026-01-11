import { _decorator } from 'cc';
import { HttpConfigFace, ServiceProtoFace } from './HttpDef';
import { frameLogger } from '../../logger/LogService';
const { ccclass, property } = _decorator;

@ccclass('HttpClient')
export class HttpClient {

    private serverUrl: string;
    private enableLog: boolean;

    constructor(ServiceProto: ServiceProtoFace) {
        this.serverUrl = ServiceProto.server;
        this.enableLog = ServiceProto.log || false;
    }

    /** GET请求 */
    public async get<T>(url: string, options?: HttpConfigFace): Promise<T> {
        url = options?.body ? `${url}?${Object.keys(options.body).map(key => key + '=' + options.body[key]).join('&')}` : url;
        return this.fetchApi<T>(url, {
            method: 'GET',
            headers: options?.headers
        });
    }

    /** POST请求 */
    public async post<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'POST',
            headers: options?.headers,
            body: JSON.stringify(options?.body)
        });
    }

    /** PUT请求 */
    public async put<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'PUT',
            headers: options?.headers,
            body: JSON.stringify(options?.body)
        })
    }

    /** DELETE请求 */
    public async delete<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'DELETE',
            headers: options?.headers,
            body: options?.body ? JSON.stringify(options.body) : undefined
        });
    }

    /** PATCH请求 */
    public async patch<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'PATCH',
            headers: options?.headers,
            body: JSON.stringify(options?.body)
        });
    }

    /** HEAD请求 */
    public async head<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'HEAD',
            headers: options?.headers
        });
    }

    /** OPTIONS请求 */
    public async options<T>(url: string, options?: HttpConfigFace): Promise<T> {
        return this.fetchApi<T>(url, {
            method: 'OPTIONS',
            headers: options?.headers
        });
    }

    /** 发送请求 */
    private fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
        return new Promise<T>(async (resolve, reject) => {
            const fullUrl = this.serverUrl + url;
            if (this.enableLog) {
                frameLogger.info(JSON.stringify({
                    "请求方法": options?.method || 'GET',
                    "请求地址": fullUrl,
                    "请求头": JSON.stringify(options?.headers || {}),
                    "请求体": options?.body || '无'
                }))
            }
            try {
                const response = await fetch(fullUrl, options);
                if (this.enableLog) {
                    frameLogger.info('响应状态:', response.status, response.statusText);
                }
                let result: any;
                try {
                    result = await response.json();
                } catch (e) {
                    result = { success: false, message: '响应体不是JSON', code: response.status };
                }
                if (!response.ok) {
                    if (this.enableLog) {
                        frameLogger.warn('请求失败:', result);
                    }
                    resolve(result as T);
                    return;
                }
                if (this.enableLog) {
                    frameLogger.info('响应数据:', result);
                    frameLogger.info('=== HTTP请求结束 ===');
                }
                resolve(result as T);
            } catch (error) {
                if (this.enableLog) {
                    frameLogger.error('请求异常:', error);
                    frameLogger.info('=== HTTP请求异常结束 ===');
                }
                reject({ success: false, message: '网络异常', code: -1 });
            }
        });
    }
    
    /** 启用日志 */
    public enableLogging(enable: boolean): void {
        this.enableLog = enable;
    }
}



