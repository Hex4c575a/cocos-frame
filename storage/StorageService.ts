import { sys } from "cc";
import { frameLogger } from "../logger/LogService";

/** 存储服务 */
export class StorageService {
    private static _instance: StorageService;
    private constructor() { }
    public static get ins() { return this._instance || (this._instance = new StorageService()); }

    /** 存储数据 */
    set(key: string, value: any, isCover = false) {
        const existingRaw = sys.localStorage.getItem(key);
        if (!isCover && existingRaw) { return };

        try {
            const storageValue = JSON.stringify(value);
            sys.localStorage.setItem(key, storageValue);
        } catch (error) {
            frameLogger.error(`[StorageService] 存储 key="${key}" 时 JSON.stringify 失败:`, error, "原始值:", value);
        }
    }

    /** 获取数据 */
    get(key: string): any {
        const rawValue = sys.localStorage.getItem(key);
        if (rawValue === null || rawValue === undefined) { 
            return null; 
        }

        try {
            return JSON.parse(rawValue);
        } catch (parseError) {
            frameLogger.error(`[StorageService] 解析 JSON key="${key}" 时出错 (数据可能不是有效的JSON或已损坏):`, parseError, "原始值:", rawValue);
            return null; 
        }
    }


    /** 获取所有数据 */
    getAll() {
        let all = new Map();
        for (let i = 0; i < sys.localStorage.length; i++) {
            const key = sys.localStorage.key(i);
            if (key) {
                all.set(key, this.get(key));
            }
        }
        return all;
    }
    
    /** 删除数据 */
    remove(key: string): void {
        sys.localStorage.removeItem(key);
    }

    /** 清空所有存储 */
    clear(): void {
        sys.localStorage.clear();
    }
}




