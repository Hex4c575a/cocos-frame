import { _decorator, Component, Node, ResolutionPolicy, screen, Size, View, view } from 'cc';
import { frameLogger } from '../logger/LogService';
const { ccclass, property } = _decorator;

/**
 * View适配
 */
@ccclass('ViewAdaptation')
export class ViewAdaptation extends Component {
    constructor() {
        super(); this.onScreenResize();
    }
    
    /** 
    * 刷新屏幕适配
    */
    public refreshAdaptation() {
        this.adaptScreen();
    }


    /**
     * @description 监听屏幕尺寸变化
     *  */
    private onScreenResize() {
        this.adaptScreen();
        screen.on('window-resize', () => {
            this.adaptScreen();
        }, this);
    }



    /**
     * @description 适配屏幕
     * */
    private adaptScreen() {
        //获取屏幕分辨率
        const screenSzie = screen.windowSize;
        //获取设计分辨率
        const designSize = view.getDesignResolutionSize();

        if (screenSzie.width === 0 || screenSzie.height === 0) {
            frameLogger.warn("[ViewAdaptation] 屏幕尺寸为零，跳过适配。");
            return;
        }

        //屏幕宽高比
        const screenRatio = screenSzie.width / screenSzie.height;
        //设计分辨率宽高比
        const designRatio = designSize.width / designSize.height;

        // 核心适配逻辑：比较宽高比
        if (screenRatio >= designRatio) {
            // 屏幕更宽或比例相同: 适配高度 FIXED_HEIGHT
            // 保证垂直方向填满设计高度，水平方向会超出设计宽度（需要 Widget 适配）
            frameLogger.log(`[ViewAdaptation] 适配策略: FIXED_HEIGHT (屏幕宽高比 ${screenRatio.toFixed(2)} >= 设计宽高比 ${designRatio.toFixed(2)})`);
            this.adaptByHeight(designSize);
        } else {
            // 屏幕更窄/更高: 适配宽度 FIXED_WIDTH
            // 保证水平方向填满设计宽度，垂直方向会超出设计高度（需要 Widget 适配）
            frameLogger.log(`[ViewAdaptation] 适配策略: FIXED_WIDTH (屏幕宽高比 ${screenRatio.toFixed(2)} < 设计宽高比 ${designRatio.toFixed(2)})`);
            this.adaptByWidth(designSize);
        }
    }



    /**
     * @description 适配宽度 
     * @param designSize 设计分辨率
     */
    private adaptByWidth(designSize: Size) {
        view.setDesignResolutionSize(designSize.width, designSize.height, ResolutionPolicy.FIXED_WIDTH);
        // view.emit('canvas-resize'); // 通常 setDesignResolutionSize 会自动触发必要的更新，可以暂时注释掉手动 emit
    }






    /**
     * @description 适配高度
     * @param designSize 设计分辨率
     */
    private adaptByHeight(designSize: Size) {
        view.setDesignResolutionSize(designSize.width, designSize.height, ResolutionPolicy.FIXED_HEIGHT);
        // view.emit('canvas-resize'); // 通常 setDesignResolutionSize 会自动触发必要的更新，可以暂时注释掉手动 emit
    }


}



