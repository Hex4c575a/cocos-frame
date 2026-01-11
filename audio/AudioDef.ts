import { AudioSource } from "cc"

/**
 * 音频类型枚举
 * 用于区分不同类型的音频，便于分类管理和控制
 */
export enum AudioType {
    /** 背景音乐 - 通常循环播放，音量较小 */
    BGM = 'bgm',
    /** 音效 - 通常短促，可以同时播放多个 */
    EFFECT = 'effect',
    /** 语音 - 通常为人声，优先级较高 */
    VOICE = 'voice',
    /** 自定义 - 用于特殊需求的音频类型 */
    CUSTOM = 'custom',
    /** 默认类型 - 当未指定类型时使用 */
    DEFAULT = 'default'
}

/**
 * 音频状态枚举
 * 用于标识音频的当前播放状态
 */
export enum AudioState {
    /** 未播放 - 初始状态或重置后的状态 */
    NONE = 'none',
    /** 播放中 - 正在播放音频 */
    PLAYING = 'playing',
    /** 暂停 - 音频播放被暂停 */
    PAUSED = 'paused',
    /** 停止 - 音频播放已停止 */
    STOPPED = 'stopped'
}

/**
 * 音频播放参数接口
 * 定义了播放音频时需要的所有参数
 */
export interface AudioPlayOptions {
    /** 音频资源路径 - 相对于资源包根目录的路径，不需要扩展名 */
    path: string,
    /** 是否循环播放 - 设置为true时会循环播放该音频 */
    loop?: boolean,
    /** 音量大小 - 范围0-1，0为静音，1为最大音量 */
    volume?: number,
    /** 资源包名称 - 指定加载音频的资源包，默认为'resources' */
    bundleName?: string,
}

/**
 * 音频配置接口
 * 定义了音频系统的全局配置参数
 */
export interface AudioConfig {
    /** 默认音量 - 未指定音量时使用的默认值 */
    defaultVolume: number,
    /** 最大音量 - 音量的上限值 */
    maxVolume: number,
    /** 最小音量 - 音量的下限值 */
    minVolume: number,
    /** 默认循环 - 未指定循环时的默认值 */
    defaultLoop: boolean,
    /** 最大同时播放数 - 每种类型的音频最多同时播放的数量 */
    maxConcurrent: number,
    /** 默认资源包名称 - 未指定资源包时使用的默认值 */
    defaultBundle: string
}



