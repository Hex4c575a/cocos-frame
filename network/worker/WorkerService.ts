import EventService from "../../event/EventService";


export class WorkerService {
    /**单例模式 */
    private static _instance: WorkerService;
    private constructor() { }
    static get ins() {
        return this._instance || (this._instance = new WorkerService());
    }


    private workerInstance: Worker; // worker实例


    /**
     * 创建一个worker
     */
    public createWorker(url: string): void {
        this.workerInstance = new Worker(url);
    }


    /**
     * 向worker发送消息
     */
    public sendMessage(msg: any): void {
        this.workerInstance.postMessage(msg);
    }


    /**
     * 接收worker发送的消息
     */
    public onMessage(callback: Function): void {
        this.workerInstance.onmessage = (e) => {
           
        };
    }


    /**
     * 销毁worker
     */
    public destroyWorker(): void {
        this.workerInstance.terminate();
    }



}


