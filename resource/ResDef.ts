/**
 * 进度回调函数类型
 */
export type ProgressCallback = (finished: number, total: number, item?: any) => void;

/**
 * 批量预加载项接口定义
 */
export interface BatchPreloadItem {
    bundleName: string;
    resPath: string;
    remark?: string;
}
