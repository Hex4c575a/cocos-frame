import { assetManager, Component, Asset, AssetManager, resources, Label, ProgressBar, SpriteFrame, Texture2D, Sprite, ImageAsset } from "cc"
import { ProgressCallback, BatchPreloadItem } from "./ResDef"
import { frameLogger } from "../logger/LogService";

/** 资源服务 */
export class ResourceService extends Component {
    private static _instance: ResourceService;
    static get ins() {
        return this._instance || (this._instance = new this());
    }

    /** 加载Bundle */
    loadBundle(bundleName: string): Promise<AssetManager.Bundle> {
        return new Promise((resolve, reject) => {
            const bundle = assetManager.getBundle(bundleName);
            if (bundle) { resolve(bundle); return }
            assetManager.loadBundle(bundleName, (err, bundle) => {
                if (err) {
                    frameLogger.error(`加载bundle [${bundleName}] 失败:`, err);
                    reject(err);
                    return;
                }
                resolve(bundle);
            })
        })
    }

    /** 批量加载Bundle */
    async loadBundles(bundleNames: string[]): Promise<void> {
        for (let bundleName of bundleNames) {
            if (assetManager.getBundle(bundleName)) { continue };
            await this.loadBundle(bundleName);
        }
    }

    /** 解析资源路径 */
    private parseAssetPath(
        pathOrBundleName: string, 
        pathInBundleIfBundleNameProvided?: string
    ): { bundleName: string, path: string } {
        let finalBundleName: string;
        let finalPath: string;

        if (pathInBundleIfBundleNameProvided !== undefined) {
            finalBundleName = pathOrBundleName;
            finalPath = pathInBundleIfBundleNameProvided;

            if (finalBundleName.includes('/') && finalBundleName !== 'resources') {
                frameLogger.warn(`_parseResourcePath: Bundle name '${finalBundleName}' contains '/' when a specific pathInBundle '${finalPath}' was also provided. This might indicate an issue.`);
            }

        } else {
            if (pathOrBundleName.includes('/')) {
                const parts = pathOrBundleName.split('/');
                if (parts[0] === '' && parts.length > 1) {
                    finalBundleName = 'resources';
                    finalPath = parts.slice(1).join('/');
                } else {
                    finalBundleName = parts[0];
                    finalPath = parts.slice(1).join('/');
                }
            } else {
                finalBundleName = 'resources';
                finalPath = pathOrBundleName;
            }
        }

        if (!finalBundleName) {
            finalBundleName = 'resources';
        }
        
        finalPath = finalPath.replace(/\\/g, '/').replace(/\/+/g, '/');
        if (finalPath.startsWith('/') && finalPath.length > 1) {
        }
        
        if (finalPath === '' && pathOrBundleName.endsWith('/') && pathInBundleIfBundleNameProvided === undefined) {
            finalPath = '.';
        }


        return { bundleName: finalBundleName, path: finalPath };
    }

    /** 加载Bundle资源 */
    async loadBundleRes<T extends Asset>(bundleNameOrPath: string, resPath?: string, progress?: ProgressCallback | null): Promise<T> {
        try {
            if (!bundleNameOrPath) {
                throw new Error('bundleNameOrPath 不能为空');
            }

            const { bundleName, path } = this.parseAssetPath(bundleNameOrPath, resPath);
            
            if (!path) {
                throw new Error(`资源路径不能为空 [bundleName: ${bundleName}]`);
            }

            const bundle = await this.loadBundle(bundleName);
            return new Promise<T>((resolve, reject) => {
                bundle.load(path, (finished, total, item) => {
                    progress && progress(finished, total, item);
                }, (err, asset) => {
                    if (err) {
                        frameLogger.error(`加载bundle资源 [${bundleName}/${path}] 失败:`, err);
                        reject(err);
                    } else {
                        if (!asset) {
                            reject(new Error(`加载的资源为空 [${bundleName}/${path}]`));
                            return;
                        }
                        resolve(asset as T);
                    }
                });
            });
        } catch (err) {
            frameLogger.error(`[ResourceService] loadBundleRes 失败:`, err);
            return Promise.reject(err);
        }
    }

    /** 加载Bundle所有资源 */
    async loadBundleAllRes<T extends Asset>(bundleName: string, progress?: ProgressCallback | null): Promise<T[]> {
        try {
            const bundle = await this.loadBundle(bundleName);
            return new Promise<T[]>((resolve, reject) => {
                bundle.loadDir('./', (finished, total, item) => {
                    progress && progress(finished, total, item);
                }, (err, assets) => {
                    if (err) {
                        frameLogger.error(`加载bundle [${bundleName}] 所有资源失败:`, err);
                        reject(err);
                    } else {
                        resolve(assets as T[]);
                    }
                });
            });
        } catch (err) {
            return Promise.reject(err);
        }
    }

    /** 预加载Bundle资源 */
    async preLoadBundleRes(bundleNameOrPath: string, resPath?: string, progress?: ProgressCallback | null): Promise<any[]> {
        try {
            const { bundleName, path } = this.parseAssetPath(bundleNameOrPath, resPath);
            const bundle = await this.loadBundle(bundleName);
            return new Promise<any[]>((resolve, reject) => {
                bundle.preload(path, (finished, total, item) => {
                    progress && progress(finished, total, item);
                }, (err, items) => {
                    if (err) {
                        frameLogger.error(`预加载bundle资源 [${bundleName}/${path}] 失败:`, err);
                        reject(err);
                    } else {
                        resolve(items);
                    }
                });
            });
        } catch (err) {
            return Promise.reject(err);
        }
    }

    /** 预加载Bundle所有资源 */
    async preLoadBundleAllRes(bundleName: string, progress?: ProgressCallback | null): Promise<any[]> {
        try {
            const bundle = await this.loadBundle(bundleName);
            return new Promise<any[]>((resolve, reject) => {
                bundle.preloadDir('./', (finished, total, item) => {
                    progress && progress(finished, total, item);
                }, (err, items) => {
                    if (err) {
                        frameLogger.error(`预加载bundle [${bundleName}] 所有资源失败:`, err);
                        reject(err);
                    } else {
                        resolve(items);
                    }
                });
            });
        } catch (err) {
            return Promise.reject(err);
        }
    }

    /** 批量预加载资源 */
    async preLoadBatchRes(path: Array<BatchPreloadItem>, progress?: ProgressCallback | null): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            let PreCount = 0;
            let PreTotal = path.length;
            if (PreTotal === 0) {
                resolve();
                return;
            }
            let hasRejected = false;

            for (let item of path) {
                this.preLoadBundleRes(item.bundleName, item.resPath)
                    .then(() => {
                        if (hasRejected) return;
                        PreCount++;
                        progress && progress(PreCount, PreTotal, item);
                        if (PreCount === PreTotal) {
                            resolve();
                        }
                    })
                    .catch(err => {
                        if (hasRejected) return;
                        hasRejected = true;
                        frameLogger.error(`批量预加载资源项 [${item.bundleName}/${item.resPath}] 失败，中断批量操作:`, err);
                        reject(err);
                    });
            }
        });
    }

    /** 释放Bundle */
    releaseBundle(bundleName: string): void {
        const bundle = assetManager.getBundle(bundleName);
        if (bundle) {
            try {
                bundle.releaseAll();
                assetManager.removeBundle(bundle);
            } catch (err) {
                frameLogger.error(`[ResourceService] 释放 Bundle [${bundleName}] 失败:`, err);
            }
        } else {
            frameLogger.warn(`[ResourceService] 尝试释放不存在或已被移除的 Bundle: ${bundleName}`);
        }
    }

    /** 释放Bundle资源 */
    releaseBundleRes(bundleNameOrPath: string, resPath?: string): void {
        const { bundleName, path } = this.parseAssetPath(bundleNameOrPath, resPath);
        const bundle = assetManager.getBundle(bundleName);
        if (bundle) {
            try {
                bundle.release(path);
            } catch (err) {
                frameLogger.error(`[ResourceService] 释放资源 [${bundleName}/${path}] 失败:`, err);
            }
        } else {
            frameLogger.warn(`[ResourceService] 尝试从不存在或已被移除的 Bundle [${bundleName}] 中释放资源。`);
        }
    }

    /** 加载网络图片 */
    async loadRemoteImage(url: string): Promise<SpriteFrame> {
        return new Promise<SpriteFrame>((resolve, reject) => {
            assetManager.loadRemote(url, (err, imageAsset) => {
                if (err) {
                    frameLogger.error(`[ResourceService] 加载网络图片失败 [${url}]:`, err);
                    reject(err);
                    return;
                }
                const spriteFrame = SpriteFrame.createWithImage(imageAsset as ImageAsset);
                resolve(spriteFrame as SpriteFrame);
            });
        });
    }
}






