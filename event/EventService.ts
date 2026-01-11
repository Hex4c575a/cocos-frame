import { Component, director } from 'cc';

/** 事件服务 */
export default class EventService extends Component {
  private static _instance: EventService;
  private constructor() { super(); }
  static get ins() { return this._instance || (this._instance = new this()) }

  /** 监听 */
  on<TFunction extends (...args: any[]) => void,>(msgId: string, callback: TFunction, target?: any) {
    director.on(msgId, callback, target);
  }

  /** 监听一次 */
  once<TFunction extends (...args: any[]) => void>(msgId: string, callback: TFunction, target?: any) {
    director.once(msgId, callback, target);
  }

  /** 取消监听 */
  off<TFunction extends (...args: any[]) => void>(msgId: string, callback: TFunction, target?: any) {
    director.off(msgId, callback, target);
  }

  /** 派发消息 */
  emit(msgId: string, ...args: any[]) {
    director.emit(msgId, ...args);
  }

  /** 移除所有监听 */
  offAll(target: any) {
    director.targetOff(target);
  }
}
