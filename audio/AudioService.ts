import { AudioSource, AudioClip, EventTarget, assetManager, Node, error, warn, log, director } from "cc";
import { AudioType, AudioState, AudioPlayOptions, AudioConfig } from "./AudioDef";

import { frameLogger } from "../logger/LogService";
import { frame } from "../index";

/** 音频服务 */
export class AudioService {
    /** 音频服务 */
    public static get ins(): AudioService {
        if (!this._instance) {
            this._instance = new this();
        }
        // 注意：如果构造函数因 frameRoot 获取失败而提前返回，这里的 _instance 可能不完全可用
        return this._instance;
    }

    /** 音频服务 */
    public setConfig(config: Partial<AudioConfig>): void {
        this.configuration = { ...this.configuration, ...config };
    }

    /** 音频服务 */
    public getConfig(): AudioConfig {
        return { ...this.configuration };
    }

    /**
     * 设置全局静音状态。
     * 会覆盖单个播放器的静音设置。
     * @param {boolean} mute - true 表示静音，false 表示取消全局静音。
     */
    public setGlobalMute(mute: boolean): void {
        if (this.globalMuted === mute) {
            return;
        }
        this.globalMuted = mute;

        // 清空单个播放器的静音记录，因为全局设置优先
        // this.mutedPlayers.clear(); // 不再清空，允许保留单独静音状态，只是暂时被全局覆盖

        this.audioRegistry.forEach((audioSource, playerId) => {
            if (audioSource && audioSource.isValid) {
                this.updateMuteStatus(playerId, audioSource); // 应用新的静音状态
            }
        });
    }

    /**
     * 获取当前全局静音状态。
     * @returns {boolean} true 表示当前处于全局静音状态。
     */
    public isGlobalMuted(): boolean {
        return this.globalMuted;
    }

    /**
     * 静音指定ID的播放器。
     * 此设置独立于全局静音，但会被全局静音覆盖。
     * @param {string} playerId - 要静音的播放器的ID。
     */
    public mutePlayer(playerId: string): void {
        if (this.mutedPlayers.get(playerId)) {
            return; // 已经是单独静音状态
        }

        const audioSource = this.getAudioPlayer(playerId);
        if (audioSource) {
            this.mutedPlayers.set(playerId, true);
            // 只有在非全局静音时，单独静音才立即生效
            if (!this.globalMuted) {
                this.updateMuteStatus(playerId, audioSource);
            }
        } else {
            frameLogger.warn(`[AudioService] 无法单独静音。播放器 '${playerId}' 未找到或无效。`);
        }
    }

    /**
     * 取消指定ID播放器的单独静音。
     * 如果当前处于全局静音状态，播放器仍将保持静音。
     * @param {string} playerId - 要取消静音的播放器的ID。
     */
    public unmutePlayer(playerId: string): void {
        if (!this.mutedPlayers.has(playerId)) {
            return; // 没有被单独静音
        }

        this.mutedPlayers.delete(playerId); // 移除单独静音标记

        const audioSource = this.getAudioPlayer(playerId);
        if (audioSource) {
            // 只有在非全局静音时，取消单独静音才立即生效
            if (!this.globalMuted) {
                this.updateMuteStatus(playerId, audioSource);
            }
        } else {
            // 播放器可能不存在了，只清理标记即可
        }
    }

    /**
     * 检查指定播放器当前是否处于静音状态（考虑全局和单独设置）。
     * @param {string} playerId - 播放器的ID。
     * @returns {boolean} true 如果播放器当前是静音的。
     */
    public isPlayerMuted(playerId: string): boolean {
        if (this.globalMuted) {
            return true;
        }
        return this.mutedPlayers.get(playerId) ?? false;
    }

    /** 
     * 创建一个音频播放器实例，并关联一个带有 AudioSource 组件的新节点。
     * 该节点会自动挂载到音频根节点 ($AUDIO_ROOT$) 下。
     * @param {string} id - 要创建的播放器的唯一ID。如果该ID已存在且有效，则直接返回现有播放器。
     * @returns {AudioSource | null} 创建成功返回 AudioSource 实例，如果ID已存在且有效，则返回现有实例。如果创建失败或节点失效，则返回 null。
     */
    public createAudioPlayer(id: string): AudioSource | null {
        if (this.audioRegistry.has(id)) {
            frameLogger.warn(`[AudioService] 播放器 ID '${id}' 已存在。`);
            const existingSource = this.audioRegistry.get(id)!;
            // 检查节点是否意外失效
            if (existingSource && existingSource.node && existingSource.node.isValid) {
                return existingSource;
            } else {
                frameLogger.warn(`[AudioService] 播放器 ID '${id}' 的节点已失效，将移除旧记录并重新创建。`);
                this.audioRegistry.delete(id);
                this.stateRegistry.delete(id);
            }
        }

        // 创建节点
        const node = new Node(id);
        // 将节点挂载到音频根节点下 (检查 _audioRoot 是否有效)
        if (!this.audioRootNode || !this.audioRootNode.isValid) {
            frameLogger.error(`[AudioService] 音频根节点无效，无法创建播放器节点 '${id}'。`);
            return null;
        }
        node.parent = this.audioRootNode;
        // 添加 AudioSource 组件
        const audioSource = node.addComponent(AudioSource);

        this.audioRegistry.set(id, audioSource);
        this.stateRegistry.set(id, AudioState.NONE);
        return audioSource;
    }

    /**
     * 获取指定ID的音频播放器实例 (AudioSource 组件)。
     * @param {string} id - 要获取的播放器的ID。
     * @returns {AudioSource | null} 如果找到有效的播放器实例，则返回 AudioSource，否则返回 null。
     */
    public getAudioPlayer(id: string): AudioSource | null {
        const source = this.audioRegistry.get(id);
        // 返回前检查节点和组件是否仍然有效
        return (source && source.node && source.node.isValid) ? source : null;
    }

    /**
     * 在指定的播放器节点上异步播放音频片段。
     * 如果播放器ID不存在或无效，会尝试自动创建。
     * 如果该播放器当前正在播放其他音频，会先停止它。
     * 会根据当前的静音状态设置初始音量。
     * @param {string} playerId - 要使用的播放器的ID。
     * @param {AudioPlayOptions} options - 播放参数，支持两种路径格式：
     * 1. 完整路径: { path: "bundleName/path/to/audio" }
     * 2. 分开格式: { path: "path/to/audio", bundleName: "bundleName" }
     * @returns {Promise<void>} 返回一个 Promise
     */
    public playAudio(playerId: string, options: AudioPlayOptions): Promise<void> {
        return new Promise(async (resolve, reject) => {
            let audioSource = this.getAudioPlayer(playerId);

            if (!audioSource) {
                frameLogger.warn(`[AudioService] 播放器 '${playerId}' 未找到或无效。正在创建它。`);
                audioSource = this.createAudioPlayer(playerId);
                if (!audioSource) {
                    const errorMsg = `创建播放器 '${playerId}' 失败`;
                    frameLogger.error(`[AudioService] ${errorMsg}`);
                    reject(new Error(errorMsg));
                    return;
                }
            }

            if (this.getAudioState(playerId) === AudioState.PLAYING) {
                this.stopAudio(playerId);
            }

            const {
                bundleName,
                path,
                loop = this.configuration.defaultLoop,
                volume = this.configuration.defaultVolume,
            } = options;

            try {
                const clip = await this.loadClipAsset(path, bundleName);
                if (!clip) {
                    throw new Error(`加载音频片段失败: ${path} (来自 Bundle ${bundleName || '默认'})`);
                }

                if (!audioSource || !audioSource.isValid) {
                    const warnMsg = `播放器 '${playerId}' 在音频加载完成时已失效，取消播放。`;
                    frameLogger.warn(`[AudioService] ${warnMsg}`);
                    return;
                }

                audioSource.clip = clip;
                audioSource.loop = loop;
                const targetVolume = this.normalizeVolume(volume);
                this.originalVolumes.set(playerId, targetVolume);
                this.updateMuteStatus(playerId, audioSource);

                audioSource.node.targetOff(this);

                if (!loop) {
                    const completeCallback = () => {
                        const currentPlayerState = this.stateRegistry.get(playerId);
                        if (currentPlayerState === AudioState.PLAYING) {
                            this.stateRegistry.set(playerId, AudioState.STOPPED);
                            resolve();
                        } else {
                        }
                        if (audioSource && audioSource.isValid) {
                            audioSource.node.off(AudioSource.EventType.ENDED, completeCallback, this);
                        }
                    };
                    audioSource.node.on(AudioSource.EventType.ENDED, completeCallback, this);
                }

                audioSource.play();
                this.stateRegistry.set(playerId, AudioState.PLAYING);

            } catch (err) {
                frameLogger.error(`[AudioService] 在播放器 '${playerId}' 上处理或播放音频 '${path}' 时出错:`, err);
                if (this.stateRegistry.has(playerId)) {
                    this.stateRegistry.set(playerId, AudioState.NONE);
                }
                reject(err);
            }
        });
    }

    /** 
     * 暂停指定ID的音频播放器。
     * 仅当播放器存在且当前状态为 PLAYING 时有效。
     * @param {string} playerId - 要暂停的播放器的ID。
     */
    public pauseAudio(playerId: string): void {
        const audioSource = this.getAudioPlayer(playerId);
        if (audioSource && this.getAudioState(playerId) === AudioState.PLAYING) {
            audioSource.pause();
            this.stateRegistry.set(playerId, AudioState.PAUSED);
        } else if (!audioSource) {
            frameLogger.warn(`[AudioService] 无法暂停。播放器 '${playerId}' 未找到或无效。`);
        } else {
            frameLogger.warn(`[AudioService] 无法暂停。播放器 '${playerId}' 当前并非播放状态 (状态: ${this.getAudioState(playerId)})。`);
        }
    }

    /** 
     * 恢复指定ID的音频播放器（如果它之前被暂停了）。
     * 仅当播放器存在且当前状态为 PAUSED 时有效。
     * @param {string} playerId - 要恢复的播放器的ID。
     */
    public resumeAudio(playerId: string): void {
        const audioSource = this.getAudioPlayer(playerId);
        if (audioSource && this.getAudioState(playerId) === AudioState.PAUSED) {
            audioSource.play();
            this.stateRegistry.set(playerId, AudioState.PLAYING);
        } else if (!audioSource) {
            frameLogger.warn(`[AudioService] 无法恢复。播放器 '${playerId}' 未找到或无效。`);
        } else {
            frameLogger.warn(`[AudioService] 无法恢复。播放器 '${playerId}' 当前并非暂停状态 (状态: ${this.getAudioState(playerId)})。`);
        }
    }

    /** 
     * 停止指定ID的音频播放器。
     * 会将播放状态设为 STOPPED，并移除可能存在的 onComplete 监听器。
     * 播放器本身及其节点仍然存在。
     * @param {string} playerId - 要停止的播放器的ID。
     */
    public stopAudio(playerId: string): void {
        const audioSource = this.getAudioPlayer(playerId);
        const currentState = this.getAudioState(playerId);

        if (audioSource && (currentState === AudioState.PLAYING || currentState === AudioState.PAUSED)) {
            audioSource.stop();
            this.stateRegistry.set(playerId, AudioState.STOPPED);
            audioSource.node.targetOff(this);
        } else if (!audioSource) {
            frameLogger.warn(`[AudioService] 无法停止。播放器 '${playerId}' 未找到或无效。`);
        }
    }

    /**
     * 设置指定ID播放器的目标音量。
     * 如果当前处于静音状态，实际音量不会改变，但目标音量会被记录，
     * 取消静音时将恢复到这个目标音量。
     * 音量值会被限制在 minVolume 和 maxVolume 之间。
     * @param {string} playerId - 播放器的ID。
     * @param {number} volume - 要设置的目标音量 (0.0 - 1.0)。
     */
    public setAudioVolume(playerId: string, volume: number): void {
        const audioSource = this.getAudioPlayer(playerId);
        if (audioSource) {
            const targetVolume = this.normalizeVolume(volume);
            this.originalVolumes.set(playerId, targetVolume);
            this.updateMuteStatus(playerId, audioSource);
        } else {
            frameLogger.warn(`[AudioService] 无法设置音量。播放器 '${playerId}' 未找到或无效。`);
        }
    }

    /**
     * 获取指定ID播放器的当前音量。
     * @param {string} playerId - 播放器的ID。
     * @returns {number | null} 返回当前实际音量值 (0.0 - 1.0)，如果播放器无效则返回 null。
     */
    public getAudioVolume(playerId: string): number | null {
        const audioSource = this.getAudioPlayer(playerId);
        return audioSource ? audioSource.volume : null;
    }

    /**
     * 获取指定ID播放器的当前状态 (PLAYING, PAUSED, STOPPED, NONE)。
     * @param {string} playerId - 播放器的ID。
     * @returns {AudioState | null} 返回当前状态枚举值，如果播放器无效则返回 null。
     */
    public getAudioState(playerId: string): AudioState | null {
        const player = this.getAudioPlayer(playerId);
        return player ? (this.stateRegistry.get(playerId) ?? AudioState.NONE) : null;
    }

    /** 
     * 销毁指定ID的音频播放器及其关联的节点。
     * 会先停止播放，然后销毁节点，并从管理器中移除记录。
     * @param {string} playerId - 要销毁的播放器的ID。
     */
    public destroyAudioPlayer(playerId: string): void {
        const audioSource = this.audioRegistry.get(playerId);
        if (audioSource) {
            if (audioSource.node && audioSource.node.isValid) {
                this.stopAudio(playerId);
                audioSource.node.destroy();
            } else {
                warn(`[AudioService] 尝试销毁的播放器 '${playerId}' 的节点已经无效。`);
            }

            this.audioRegistry.delete(playerId);
            this.stateRegistry.delete(playerId);
            this.originalVolumes.delete(playerId);
            this.mutedPlayers.delete(playerId);
        } else {
            frameLogger.warn(`[AudioService] 无法销毁。播放器 '${playerId}' 未在管理器中找到记录。`);
        }
    }

    /**
     * 销毁所有由 AudioService 创建的音频播放器及其关联节点。
     * 通常在游戏退出或需要彻底清理音频资源时调用。
     */
    public destroyAllAudioPlayers(): void {
        const playerIds = Array.from(this.audioRegistry.keys());
        playerIds.forEach(id => this.destroyAudioPlayer(id));
    }

    /**
     * 异步加载音频片段 (AudioClip)。
     * 支持两种路径格式：
     * 1. 完整路径: "bundleName/path/to/audio"
     * 2. 分开格式: bundleName + path
     * @param {string} path - 音频资源路径
     * @param {string} [bundleName] - 音频资源所在的 Asset Bundle 名称（可选）
     * @returns {Promise<AudioClip | null>} 加载成功返回 AudioClip 实例，失败则返回 null。
     * @private
     */
    private loadClipAsset(path: string, bundleName?: string): Promise<AudioClip | null> {
        return new Promise((resolve) => {
            // 处理完整路径格式
            let finalBundleName = bundleName;
            let finalPath = path;
            
            if (!bundleName && path.includes('/')) {
                const parts = path.split('/');
                finalBundleName = parts[0];
                finalPath = parts.slice(1).join('/');
            }

            // 如果没有指定 bundleName，使用默认值
            finalBundleName = finalBundleName || this.configuration.defaultBundle;

            const bundle = assetManager.getBundle(finalBundleName);
            if (!bundle) {
                frameLogger.error(`[AudioService] 资源包 '${finalBundleName}' 未找到。`);
                resolve(null);
                return;
            }

            bundle.load(finalPath, AudioClip, (err, clip: AudioClip) => {
                if (err) {
                    frameLogger.error(`[AudioService] 从资源包 '${finalBundleName}' 加载 AudioClip '${finalPath}' 失败:`, err);
                    resolve(null);
                } else {
                    if (clip instanceof AudioClip) {
                        resolve(clip);
                    } else {
                        frameLogger.error(`[AudioService] 资源 '${finalPath}' 加载成功但类型不是 AudioClip。`);
                        resolve(null);
                    }
                }
            });
        });
    }

    /**
     * 将音量值限制在配置的最小和最大音量之间。
     * @param {number} volume - 输入的音量值。
     * @returns {number} 经过限制处理后的音量值。
     * @private
     */
    private normalizeVolume(volume: number): number {
        return Math.max(this.configuration.minVolume, Math.min(this.configuration.maxVolume, volume));
    }

    /**
     * 根据当前的全局和单个静音状态，应用正确的音量到指定的 AudioSource。
     * @param {string} playerId - 播放器ID。
     * @param {AudioSource} audioSource - 要应用状态的 AudioSource 组件。
     * @private
     */
    private updateMuteStatus(playerId: string, audioSource: AudioSource): void {
        const isMuted = this.isPlayerMuted(playerId); // 检查最终是否需要静音

        if (isMuted) {
            if (audioSource.volume > 0) { // 只有在当前有声音时才记录原始音量
                this.originalVolumes.set(playerId, audioSource.volume);
                audioSource.volume = 0;
            } else if (!this.originalVolumes.has(playerId)) {
                // 如果当前音量已经是0，且没有记录原始音量，则尝试记录配置的默认音量
                this.originalVolumes.set(playerId, this.configuration.defaultVolume);
            }
        } else {
            // 取消静音
            const originalVolume = this.originalVolumes.get(playerId);
            if (originalVolume !== undefined) { // 确保有记录才恢复
                audioSource.volume = this.normalizeVolume(originalVolume);
                this.originalVolumes.delete(playerId); // 清理记录
            } else {
                // 没有原始音量记录，保持当前音量
            }
        }
    }
}




