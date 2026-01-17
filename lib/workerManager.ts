type MessageType =
  | "INIT"
  | "GENERATE_TEXT"
  | "GET_STATUS"
  | "INIT_COMPLETE"
  | "GENERATION_COMPLETE"
  | "ERROR"
  | "STATUS";

interface WorkerMessage {
  type: MessageType;
  payload?: Record<string, any>;
  text?: string;
  success?: boolean;
  isReady?: boolean;
  isInitializing?: boolean;
  error?: string;
}

export class WorkerManager {
  private worker: Worker | null = null;
  private messageHandlers: Map<string, (data: any) => void> = new Map();
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.initWorker();
  }

  private initWorker() {
    if (typeof window === "undefined") return;

    try {
      this.worker = new Worker(
        new URL("../app/workers/transformer.worker.ts", import.meta.url),
        {
          type: "module",
        },
      );

      this.worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
        const { type, ...data } = event.data;
        const handler = this.messageHandlers.get(type);
        if (handler) {
          handler(data);
        }
      };

      this.worker.onerror = (error) => {
        console.error("Worker error:", error);
      };
    } catch (error) {
      console.error("Failed to create worker:", error);
    }
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error("Worker not available"));
        return;
      }

      // const timeout = setTimeout(() => {
      //   reject(new Error("Worker initialization timeout"));
      // }, 2 * 120 * 1000); // 2 minutes timeout

      this.messageHandlers.set("INIT_COMPLETE", (data: any) => {
        // clearTimeout(timeout);
        this.isInitialized = true;
        this.messageHandlers.delete("INIT_COMPLETE");
        resolve();
      });

      this.messageHandlers.set("ERROR", (data: any) => {
        // clearTimeout(timeout);
        this.messageHandlers.delete("ERROR");
        reject(new Error(data.error));
      });

      this.worker.postMessage({ type: "INIT" });
    });

    return this.initPromise;
  }

  async generateText(
    message: string,
    maxLength: number = 256,
  ): Promise<string> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error("Worker not available"));
        return;
      }

      // const timeout = setTimeout(() => {
      //   reject(new Error("Text generation timeout"));
      // }, 60000); // 1 minute timeout

      this.messageHandlers.set("GENERATION_COMPLETE", (data: any) => {
        // clearTimeout(timeout);
        this.messageHandlers.delete("GENERATION_COMPLETE");
        resolve(data.text);
      });

      this.messageHandlers.set("ERROR", (data: any) => {
        // clearTimeout(timeout);
        this.messageHandlers.delete("ERROR");
        reject(new Error(data.error));
      });

      this.worker.postMessage({
        type: "GENERATE_TEXT",
        payload: { message, maxLength },
      });
    });
  }

  async getStatus(): Promise<{ isReady: boolean; isInitializing: boolean }> {
    if (!this.worker) {
      return { isReady: false, isInitializing: false };
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve({ isReady: false, isInitializing: false });
      }, 5000);

      this.messageHandlers.set("STATUS", (data: any) => {
        clearTimeout(timeout);
        this.messageHandlers.delete("STATUS");
        resolve({ isReady: data.isReady, isInitializing: data.isInitializing });
      });

      if (this.worker) {
        this.worker.postMessage({ type: "GET_STATUS" });
      }
    });
  }

  terminate() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      this.messageHandlers.clear();
    }
  }
}
