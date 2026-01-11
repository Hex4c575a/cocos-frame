/** 数据工具类 */
export class DataTool {
    private constructor() {}

    /** json对象转换为URL参数 */
    public static objToUrlParam(obj: Record<string, any>): string {
        return Object.keys(obj)
            .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(obj[key])}`)
            .join('&');
    }

    /** URL参数转换为json对象 */
    public static urlParamToObj(url: string | URL): Record<string, string> {
        const searchParams = typeof url === 'string' 
            ? new URLSearchParams(url.includes('?') ? url.split('?')[1] : url)
            : new URLSearchParams(url.search);

        const paramObj: Record<string, string> = {};
        for (const [key, value] of searchParams) {
            paramObj[key] = decodeURIComponent(value);
        }
        return paramObj;
    }
}
