import { _decorator } from 'cc';
const { ccclass } = _decorator;

/**
 * 定义框架日志级别
 */
export enum LogLevel {
    NONE = 0,    // 关闭所有日志
    ERROR = 1,   // 只显示错误
    WARN = 2,    // 显示错误和警告
    INFO = 3,    // 显示错误、警告和普通信息 (默认)
    DEBUG = 4,   // 显示所有日志 (包括调试信息)
}

// 定义样式常量，方便复用和修改
const FRAME_PREFIX_STYLE_BASE = 'padding: 2px; border-radius: 3px 0 0 3px; color: white;';
const FRAME_MESSAGE_STYLE_BASE = 'padding: 2px; border-radius: 0 3px 3px 0; border: 1px solid;';

const FRAME_PREFIX_STYLE_INFO = `background:#4cb8d9; ${FRAME_PREFIX_STYLE_BASE}`;
const FRAME_MESSAGE_STYLE_INFO = `${FRAME_MESSAGE_STYLE_BASE} border-color: #4cb8d9; color: #4cb8d9;`;

const FRAME_PREFIX_STYLE_WARN = `background:#ff7f50; ${FRAME_PREFIX_STYLE_BASE}`;
const FRAME_MESSAGE_STYLE_WARN = `${FRAME_MESSAGE_STYLE_BASE} border-color: #ff7f50; color: #ff7f50;`;

const FRAME_PREFIX_STYLE_ERROR = `background:#ff4757; ${FRAME_PREFIX_STYLE_BASE}`;
const FRAME_MESSAGE_STYLE_ERROR = `${FRAME_MESSAGE_STYLE_BASE} border-color: #ff4757; color: #ff4757;`;

const FRAME_PREFIX_STYLE_DEBUG = `background:#7f8c8d; ${FRAME_PREFIX_STYLE_BASE}`; // 使用灰色表示 Debug
const FRAME_MESSAGE_STYLE_DEBUG = `${FRAME_MESSAGE_STYLE_BASE} border-color: #7f8c8d; color: #7f8c8d;`;

const FRAME_PREFIX_STYLE_SUCCESS = `background:#28b463; ${FRAME_PREFIX_STYLE_BASE}`;
const FRAME_MESSAGE_STYLE_SUCCESS = `${FRAME_MESSAGE_STYLE_BASE} border-color: #28b463; color: #28b463;`;


/**
 * 框架内部专用日志服务。
 * 控制框架自身的日志输出级别，不影响项目应用层日志。
 */
@ccclass('LogService')
export class LogService {
    private static _instance: LogService;
    // 框架日志级别，默认 INFO。可以根据需要调整或从配置读取。
    // 例如：在开发时设置为 LogLevel.DEBUG，发布时设置为 LogLevel.WARN 或 LogLevel.ERROR
    private logLevel: LogLevel = LogLevel.INFO;

    /** 是否开启框架日志 */
    private enabled: boolean = true;

    private constructor() {}

    /** 获取 LogService 的单例实例 */
    public static get ins(): LogService {
        return this._instance || (this._instance = new this());
    }

    /**
     * 设置框架日志级别
     * @param level 新的日志级别
     */
    public setLevel(level: LogLevel): void {
        // 使用原生 console 打印级别变化，并应用样式
        console.log(`%c[Frame]%c[LogService] 设置框架日志级别为: ${LogLevel[level]}`, FRAME_PREFIX_STYLE_INFO, 'color: #4cb8d9;');
        this.logLevel = level;
    }

    /** 获取当前框架日志级别 */
    public get level(): LogLevel {
        return this.logLevel;
    }

    // --- 框架日志方法 ---

    /** 输出 INFO 级别的框架日志 */
    public log(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.INFO && this.enabled) {
            if (typeof message === 'string') {
                console.log(`%c[Frame]%c ${message}`, FRAME_PREFIX_STYLE_INFO, FRAME_MESSAGE_STYLE_INFO, ...optionalParams);
            } else {
                // 对于非字符串主消息，退回普通打印，但仍加前缀
                console.log('[Frame]', message, ...optionalParams);
            }
        }
    }

    /** 输出 WARN 级别的框架日志 */
    public warn(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.WARN && this.enabled) {
            if (typeof message === 'string') {
                console.warn(`%c[Frame]%c ${message}`, FRAME_PREFIX_STYLE_WARN, FRAME_MESSAGE_STYLE_WARN, ...optionalParams);
            } else {
                console.warn('[Frame]', message, ...optionalParams);
            }
        }
    }

    /** 输出 ERROR 级别的框架日志 */
    public error(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.ERROR && this.enabled) {
            if (typeof message === 'string') {
                console.error(`%c[Frame]%c ${message}`, FRAME_PREFIX_STYLE_ERROR, FRAME_MESSAGE_STYLE_ERROR, ...optionalParams);
            } else {
                console.error('[Frame]', message, ...optionalParams);
            }
        }
    }

    /** 输出 DEBUG 级别的框架日志 */
    public debug(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.DEBUG && this.enabled) {
            if (typeof message === 'string') {
                // Debug 使用 console.log 输出
                console.log(`%c[Frame][DEBUG]%c ${message}`, FRAME_PREFIX_STYLE_DEBUG, FRAME_MESSAGE_STYLE_DEBUG, ...optionalParams);
            } else {
                console.log('[Frame][DEBUG]', message, ...optionalParams);
            }
        }
    }

    /** 输出 INFO 级别的框架日志 */
    public info(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.INFO && this.enabled) {
            console.log(`%c[Frame]%c ${message}`, FRAME_PREFIX_STYLE_INFO, FRAME_MESSAGE_STYLE_INFO, ...optionalParams);
        }
    }


    public success(message?: any, ...optionalParams: any[]): void {
        if (this.logLevel >= LogLevel.INFO && this.enabled) {
            console.log(`%c[Frame]%c ${message}`, FRAME_PREFIX_STYLE_SUCCESS, FRAME_MESSAGE_STYLE_SUCCESS, ...optionalParams);
        }
    }
    
}

/**
 * 导出的框架专用日志服务单例实例，方便框架内部调用
 */
export const frameLogger = LogService.ins;

