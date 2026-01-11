import { frameLogger } from "../../logger/LogService";
import { MessageFormatter } from "./WebSocketDef";

/**
 * 通用消息格式化器集合
 * 提供多种常见的WebSocket消息格式实现
 */
export const MessageFormatters = {
    /**
     * 默认格式: { type: msgId, data: msg }
     */
    default: {
        format: (msgId: string, msg: any): string => {
            return JSON.stringify({ type: msgId, data: msg });
        },
        parse: (data: string): { msgId: string, msg: any } | null => {
            try {
                let msgData = JSON.parse(data);
                if (typeof msgData.type === 'string' && msgData.hasOwnProperty('data')) {
                    return {
                        msgId: msgData.type,
                        msg: msgData.data
                    };
                }
                return null;
            } catch (error) {
                frameLogger.error("消息解析错误:", error);
                return null;
            }
        }
    }
};

/**
 * 获取指定格式的消息格式化器
 * @param formatName 格式名称
 * @returns 消息格式化器
 */
export function getMessageFormatter(formatName: string): MessageFormatter {
    return MessageFormatters[formatName] || MessageFormatters.default;
} 