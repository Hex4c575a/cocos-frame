/** 时间工具类 */
export class TimeTool {
    private constructor() {}

    /** 获取当前时间戳(毫秒) */
    public static getNowTime(): number {
        return new Date().getTime();
    }

    /** 通过时间戳获取时间 */
    public static getTimeData(nowTime?: number) {
        nowTime = nowTime || new Date().getTime();
        let time = <{day: number, hour: number,minute: number,second: number,}>{};
        time.day = this.getDayForTime(nowTime);
        time.hour = this.getHourForTime(nowTime);
        time.minute = this.getMinuteForTime(nowTime);
        time.second = this.getSecondForTime(nowTime);
        return time;
    }

    /** 通过时间戳获取时分秒字符串 */
    public static getStrToHMSForSecond(time?: number): string {
        let second = this.getSecondForTime(time);
        let H = this.prefixInteger(Math.floor(second / 60 / 60));
        let M = this.prefixInteger(Math.floor(second / 60 % 60));
        let S = this.prefixInteger(Math.floor(second % 60 % 60));
        return H + ":" + M + ":" + S;
    }

    /** 通过时间戳获取年月日 */
    public static getStrToYMDForDate(time?: number): string {
        let date = time ? new Date(time) : new Date();
        let Y = date.getFullYear();
        let M = date.getMonth() + 1;
        let D = date.getDate();
        return Y + "." + M + "." + D;
    }

    /** 通过时间戳获取年月日 */
    public static getStr2ToYMDForDate(time?: number): string {
        let date = time ? new Date(time) : new Date();
        let Y = date.getFullYear();
        let M = date.getMonth() + 1;
        let D = date.getDate();
        return Y + "-" + M + "-" + D;
    }

    /** 获取两个时间戳相差的秒数 */
    public static getSecondTimeDiff(time1?: number, time2?: number): number {
        return this.getSecondForTime(time2) - this.getSecondForTime(time1);
    }

    /** 获取两个时间戳相差的分钟数 */
    public static getMinuteTimeDiff(time1?: number, time2?: number): number {
        return this.getMinuteForTime(time2) - this.getMinuteForTime(time1);
    }

    /** 获取两个时间戳相差的小时数 */
    public static getHourTimeDiff(time1?: number, time2?: number): number {
        return this.getHourForTime(time2) - this.getHourForTime(time1);
    }

    /** 获取两个时间戳相差的天数 */
    public static getDayTimeDiff(time1?: number, time2?: number): number {
        return this.getDayForTime(time2) - this.getDayForTime(time1);
    }

    /** 通过时间戳获取天数 */
    public static getDayForTime(time?: number): number {
        time = time || new Date().getTime();
        return Math.floor(time / (24 * 60 * 60 * 1000));
    }

    /** 通过时间戳获取小时数 */
    public static getHourForTime(time?: number): number {
        time = time || new Date().getTime();
        return Math.floor(time / (60 * 60 * 1000));
    }

    /** 通过时间戳获取分钟数 */
    public static getMinuteForTime(time?: number): number {
        time = time || new Date().getTime();
        return Math.floor(time / (60 * 1000));
    }

    /** 通过时间戳获取秒数 */
    public static getSecondForTime(time?: number): number {
        time = time || new Date().getTime();
        return Math.floor(time / 1000);
    }

    /** 数字整数前边补零并返回字符串 */
    private static prefixInteger(num: number, length = 2): string {
        return (Array(length).join('0') + num).slice(-length);
    }
}
