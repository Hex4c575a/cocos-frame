import { assetManager, ImageAsset, SpriteFrame, Texture2D } from "cc";

/** 图像工具类 */
export class ImageTool {
    private constructor() {}

    /** base64转换成SpriteFrame */
    public static base64ToSpriteFrame(base64: string): Promise<SpriteFrame> {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                const texture = new Texture2D();
                const imageAsset = new ImageAsset(image);
                texture.image = imageAsset;
                const spriteFrame = new SpriteFrame();
                spriteFrame.texture = texture;
                resolve(spriteFrame);
            };
            image.onerror = reject;
            image.src = base64;
        });
    }

    /** 远程图片URL转换成SpriteFrame */
    public static urlToSpriteFrame(url: string): Promise<SpriteFrame> {
        return new Promise((resolve, reject) => {
            assetManager.loadRemote<ImageAsset>(url, (err, imageAsset) => {
                if (err) {
                    reject(err);
                    return;
                }
                const spriteFrame = SpriteFrame.createWithImage(imageAsset);
                resolve(spriteFrame);
            });
        });
    }

    /** SpriteFrame转换成base64 */
    public static spriteFrameToBase64(spriteFrame: SpriteFrame, format: 'png' | 'jpeg' = 'png'): string {
        console.warn('spriteFrameToBase64 方法暂未实现');
        return '';
    }

    /** 检查图片URL是否有效 */
    public static isImageUrlValid(url: string): Promise<boolean> {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
        });
    }

    /** 获取图片的实际尺寸 */
    public static getImageSize(url: string): Promise<{width: number, height: number}> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                resolve({
                    width: img.width,
                    height: img.height
                });
            };
            img.onerror = reject;
            img.src = url;
        });
    }

    /** 预加载图片 */
    public static preloadImages(urls: string[]): Promise<void> {
        const promises = urls.map(url => {
            return new Promise<void>((resolve) => {
                const img = new Image();
                img.onload = () => resolve();
                img.onerror = () => resolve();
                img.src = url;
            });
        });
        return Promise.all(promises).then(() => {});
    }
}
