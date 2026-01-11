import { isValid, director, Node } from "cc";
import { AudioService } from "./audio/AudioService";
import EventService from "./event/EventService";
import { HttpService } from "./network/http/HttpService";
import { WebSocketService } from "./network/websocket/WebSocketService";
import { WorkerService } from "./network/worker/WorkerService";
import { ResourceService } from "./resource/ResourceService";
import { StorageService } from "./storage/StorageService";
import { ViewService } from "./view/ViewService";
import { AnalyticsService } from "./analytics/AnalyticsService";
import { frameLogger, LogService } from "./logger/LogService";

/** 框架管理器 */
class FrameManager {
    private rootNode: Node;
    private serviceCache = new Map<string, any>();

    /** 框架根节点 */
    public get frameRoot(): Node {
        if (!this.rootNode || !isValid(this.rootNode, true)) {
            frameLogger.log(`[FrameManager] 初始化框架根节点: GameFramework`);
            this.rootNode = new Node("GameFramework");
            director.addPersistRootNode(this.rootNode);
        }
        return this.rootNode;
    }

    /** 音频服务 */
    public get audio(): AudioService {
        return this.getOrCreateService('audio', () => AudioService.ins);
    }

    /** 资源服务 */
    public get res(): ResourceService {
        return this.getOrCreateService('res', () => ResourceService.ins);
    }

    /** 事件服务 */
    public get event(): EventService {
        return this.getOrCreateService('event', () => EventService.ins);
    }

    /** 日志服务 */
    public get logger(): LogService {
        return frameLogger;
    }

    /** 存储服务 */
    public get storage(): StorageService {
        return this.getOrCreateService('storage', () => StorageService.ins);
    }

    /** 视图服务 */
    public get view(): ViewService {
        return this.getOrCreateService('view', () => ViewService.ins);
    }

    /** HTTP服务 */
    public get http(): HttpService {
        return this.getOrCreateService('http', () => HttpService.ins);
    }

    /** WebSocket服务 */
    public get ws(): WebSocketService {
        return this.getOrCreateService('ws', () => WebSocketService.ins);
    }

    /** Worker服务 */
    public get worker(): WorkerService {
        return this.getOrCreateService('worker', () => WorkerService.ins);
    }

    /** 统计服务 */
    public get analytics(): AnalyticsService {
        return this.getOrCreateService('analytics', () => AnalyticsService.ins);
    }

    /** 获取或创建服务 */
    private getOrCreateService<T>(key: string, factory: () => T): T {
        if (!this.serviceCache.has(key)) {
            this.serviceCache.set(key, factory());
        }
        return this.serviceCache.get(key) as T;
    }
}

/** 框架实例 */
export const frame = new FrameManager();

/** 导出常用类和工具 */
export { frameLogger, LogService, LogLevel } from './logger/LogService';
export { ViewBase } from './view/ViewBase';
export { CryptoTool } from './tools/CryptoTool';
export { DataTool } from './tools/DataTool';
export { ImageTool } from './tools/ImageTool';
export { MathTool } from './tools/MathTool';
export { NodeTool } from './tools/NodeTool';
export { TimeTool } from './tools/TimeTool';
export { TweenTool } from './tools/TweenTool';

/** 导出类型定义 */
export type { AudioConfig, AudioPlayOptions, AudioState, AudioType } from './audio/AudioDef';
export type { ViewConfigType, ViewType, LayerConfigType, LayerType } from './view/ViewDef';
