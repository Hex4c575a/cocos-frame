
/** 加密工具类 */
export class CryptoTool {
    private static readonly key: string = '1234567890123456';
    private constructor() {}

    /** 简单XOR加密 */
    public static encryptAes(value: any): string {
        const jsonStr = JSON.stringify(value);
        return this.xorEncrypt(jsonStr, this.key);
    }

    /** 简单XOR解密 */
    public static decryptAes(value: string): any {
        const decryptedStr = this.xorDecrypt(value, this.key);
        try {
            return JSON.parse(decryptedStr);
        } catch {
            return decryptedStr;
        }
    }

    /** 简单散列函数（替代SHA1） */
    public static encryptSha1(value: string): string {
        return this.customHash(value, 40);
    }

    /** 简单散列函数（替代MD5） */
    public static encryptMd5(value: string): string {
        return this.customHash(value, 32);
    }

    /** Base64加密 */
    public static encryptBase64(value: string): string {
        return this.customBase64Encode(value);
    }

    /** Base64解密 */
    public static decryptBase64(value: string): string {
        return this.customBase64Decode(value);
    }

    /** XOR加密算法 */
    private static xorEncrypt(text: string, key: string): string {
        let result = '';
        for (let i = 0; i < text.length; i++) {
            const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
            result += String.fromCharCode(charCode);
        }
        return this.customBase64Encode(result);
    }

    /** XOR解密算法 */
    private static xorDecrypt(encrypted: string, key: string): string {
        const text = this.customBase64Decode(encrypted);
        let result = '';
        for (let i = 0; i < text.length; i++) {
            const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
            result += String.fromCharCode(charCode);
        }
        return result;
    }

    /** 自定义散列函数 */
    private static customHash(text: string, length: number): string {
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            const char = text.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        
        hash = Math.abs(hash);
        let result = hash.toString(16);
        while (result.length < length) {
            hash = ((hash << 5) - hash) + result.charCodeAt(0);
            result += Math.abs(hash).toString(16);
        }
        
        return result.substring(0, length);
    }

    /** 自定义Base64编码 */
    private static customBase64Encode(text: string): string {
        return btoa(encodeURIComponent(text));
    }

    /** 自定义Base64解码 */
    private static customBase64Decode(encoded: string): string {
        return decodeURIComponent(atob(encoded));
    }
}
