import { _decorator, Component, Node } from 'cc';
const { ccclass, property } = _decorator;

/** 友盟统计初始化参数 */
interface UmaInitOptions {
    appKey: string;
    debug?: boolean;
    autoSendPV?: boolean;
    idType?: string;
}

/** 友盟统计队列项 */
interface AplusQueueItem {
    action: string;
    arguments: any[];
}

/** 用户信息接口 */
interface UserInfo {
    ak: string;          // appkey
    sdt: string;         // sdktype
    aid?: string;        // appid
    uin?: string;        // 用户昵称
    uia?: string;        // 头像url
    uig?: string;        // 性别
    uit?: string;        // 国家
    uip?: string;        // 省
    uic?: string;        // 城市
    uil?: string;        // 语言
    id: string;          // 用户id
    it: string;          // id_type
}

/** 声明全局window对象 */
declare global {
    interface Window {
        aplus_queue: AplusQueueItem[];
        aplus: {
            getNextTrackCode: (data: any, callback: (data: any) => void) => void;
            trackShare: (data: any, callback?: () => void) => void;
            uploadUserProfile: (ui: string, callback?: (res: any) => void) => void;
            getMetaInfo: (metaName: string) => any;
        };
    }
}

/** 友盟统计管理器 */
@ccclass('AnalyticsService')
export class AnalyticsService extends Component {
    /** 单例模式 */
    private static _instance: AnalyticsService;
    private constructor() { super(); }
    public static get ins() { return this._instance || (this._instance = new this()); }

    /** 是否初始化完成 */
    private _isInited: boolean = false;

    /** 初始化 */
    init(options: UmaInitOptions) {
        if (this._isInited) return;
        
        (function(w: Window, d: Document, s: string, q: string, i: string) {
            w[q] = w[q] || [];
            const f = d.getElementsByTagName(s)[0];
            const j = d.createElement(s) as HTMLScriptElement;
            j.async = true;
            j.id = 'beacon-aplus';
            j.src = 'https://d.alicdn.com/alilog/mlog/aplus/' + i + '.js';
            f.parentNode?.insertBefore(j, f);
        })(window, document, 'script', 'aplus_queue', '203467608');
   
        // 集成应用的appKey
        window.aplus_queue.push({
            action: 'aplus.setMetaInfo',
            arguments: ['appKey', options.appKey]
        });

        // sdk提供手动pv发送机制，启用手动pv(即关闭自动pv)，需设置aplus-waiting=MAN;
        window.aplus_queue.push({
            action: 'aplus.setMetaInfo',
            arguments: ['aplus-waiting', options.autoSendPV ? 'AUTO' : 'MAN']
        });

        // 是否开启调试模式 
        if (options.debug) {
            window.aplus_queue.push({
                action: 'aplus.setMetaInfo',
                arguments: ['DEBUG', true]
            });
        }

        // 是否指定用作计算umid的id类型
        if (options.idType) {
            window.aplus_queue.push({
                action: 'aplus.setMetaInfo',
                arguments: ['aplus-idtype', options.idType]
            });
        }

        this._isInited = true;
    }

    /** 发送页面PV */
    public sendPV(pageName: string, params?: Record<string, any>) {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus_queue.push({
            action: 'aplus.sendPV',
            arguments: [{
                is_auto: false,
                page_name: pageName
            }, params || {}]
        });
    }

    /** 发送点击事件 */
    public record(eventId: string, params?: Record<string, any>) {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus_queue.push({
            action: 'aplus.record',
            arguments: [eventId, 'CLK', params || {}]
        });
    }

    /** 设置元数据 */
    public setMetaInfo(metaName: string, metaValue: any, mode: 'OVERWRITE' | 'APPEND' = 'OVERWRITE') {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus_queue.push({
            action: 'aplus.setMetaInfo',
            arguments: [metaName, metaValue, mode]
        });
    }

    /** 获取下一个分享的trackCode */
    public getNextTrackCode(data: {
        appkey: string;
        openid: string;
        unionId: string;
        trackCode?: string;
        rootTrackCode?: string;
        url?: string;
    }, callback: (data: any) => void) {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus.getNextTrackCode(data, callback);
    }

    /** 追踪分享事件 */
    public trackShare(params?: Record<string, any>, callback?: () => void) {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus.trackShare(params || {}, callback);
    }

    /** 上传用户信息 */
    public uploadUserProfile(userInfo: UserInfo, callback?: (res: any) => void) {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return;
        }

        window.aplus.uploadUserProfile(JSON.stringify(userInfo), callback);
    }

    /** 获取元数据信息 */
    public getMetaInfo(metaName: string): any {
        if (!this._isInited) {
            console.warn('友盟统计未初始化！');
            return null;
        }

        return window.aplus.getMetaInfo(metaName);
    }
} 
