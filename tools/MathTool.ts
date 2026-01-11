/** 数学工具类 */
export class MathTool {
    private constructor() {}

    /** 获取随机数 */
    public static random(x1: number, x2: number, isInteger = true): number {
        if (isInteger) {
            return x1 + Math.floor(Math.random() * (x2 - x1 + 1));
        }
        return Math.random() * (x2 - x1) + x1;
    }

    /** 获取随机长度的ID */
    public static randomId(len: number): string {
        let str = "";
        for (let i = 0; i < len; i++) {
            str += this.random(0, 35, true) < 10 ? 
                this.random(0, 9, true) : 
                String.fromCharCode(this.random(97, 122, true));
        }
        return str;
    }

    /** 根据概率数组随机返回index */
    public static chooseRandom(chooseArr: Array<number>): number {
        let total = 0;
        for (let i = 0; i < chooseArr.length; i++) {
            total += chooseArr[i];
        }
        let randNum = this.random(0, total, false);
        for (let i = 0; i < chooseArr.length; i++) {
            if (randNum < chooseArr[i] && chooseArr[i] > 0) {
                return i;
            } else {
                randNum -= chooseArr[i];
            }
        }
        return chooseArr.length - 1;
    }

    /** 随机返回数组的index */
    public static randomArray(index: number, arr: Array<any>): number {
        return this.random(index, arr.length - 1, true);
    }

    /** 弧度折射Y轴 */
    public static refractionY(rad: number): number {
        return Math.atan2(Math.sin(rad), -Math.cos(rad));
    }

    /** 弧度折射X轴 */
    public static refractionX(rad: number): number {
        return Math.atan2(-Math.sin(rad), Math.cos(rad));
    }

    /** 重新洗牌一个数组 */
    public static shuffleArray<T>(arr: Array<T>): void {
        for (let i = 0; i < arr.length; i++) {
            let tempR = this.random(0, arr.length - 1);
            if (tempR != i) {
                let temp = arr[i];
                arr[i] = arr[tempR];
                arr[tempR] = temp;
            }
        }
    }

    /** 数组对象排序 */
    public static sortArrayByProperty<T>(arr: Array<T>, sortName: keyof T, isReverse = false): void {
        if (!isReverse) {
            arr.sort((a, b) => {
                return (a[sortName] as any) - (b[sortName] as any);
            });
        } else {
            arr.sort((a, b) => {
                return (b[sortName] as any) - (a[sortName] as any);
            });
        }
    }

    /** 取一定范围内不重复的数字 */
    public static getUniqueRandomNumbers(minNum: number, maxNum: number, count: number): number[] {
        let arr: number[] = [];
        for (let i = minNum; i <= maxNum; i++) {
            arr.push(i);
        }
        const tempLen = arr.length - count;
        for (let i = 0; i < tempLen; i++) {
            let tempI = this.random(0, arr.length - 1);
            arr.splice(tempI, 1);
        }
        return arr;
    }

    /** 数字转中文 */
    public static digitToChinese(digit: number): string {
        const chnNum = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
        const chnNumUnit = ["", "十", "百", "千"];
        let tmp = "";
        let chnString = "";
        let zero = true;
        let unitIndex = 0;
        let isTen = false;

        if (digit > 9 && digit < 20) {
            isTen = true;
        }

        while (digit > 0) {
            let num = digit % 10;
            if (num === 0) {
                if (!zero) {
                    zero = true;
                    chnString = chnNum[num] + chnString;
                }
            } else {
                zero = false;
                tmp = isTen && unitIndex == 1 ? "" : chnNum[num];
                tmp += chnNumUnit[unitIndex];
                chnString = tmp + chnString;
            }
            unitIndex++;
            digit = Math.floor(digit / 10);
        }
        return chnString;
    }
}
