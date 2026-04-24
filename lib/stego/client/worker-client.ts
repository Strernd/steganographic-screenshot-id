"use client";

import type {
  FlushQueueResponse,
  GetQueueStatusRequest,
  QueueSnapshotRequest,
  QueueSnapshotResponse,
  StegoWorkerRequest,
  StegoWorkerResponse,
  WorkerQueueStatus,
} from "@/workers/messages";

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
};

type QueueStatusListener = (status: WorkerQueueStatus) => void;

class StegoWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingRequest>();
  private listeners = new Set<QueueStatusListener>();

  private ensureWorker() {
    if (this.worker) {
      return this.worker;
    }

    this.worker = new Worker(
      new URL("../../../workers/stego.worker.ts", import.meta.url),
      {
        type: "module",
      },
    );
    this.worker.addEventListener("message", (event) => {
      const message = event.data as StegoWorkerResponse;

      if (message.type === "QUEUE_STATUS") {
        for (const listener of this.listeners) {
          listener(message.payload);
        }

        return;
      }

      const requestId = "requestId" in message ? message.requestId : null;

      if (!requestId) {
        return;
      }

      const pending = this.pending.get(requestId);

      if (!pending) {
        return;
      }

      this.pending.delete(requestId);

      if (message.type === "WORKER_ERROR") {
        pending.reject(new Error(message.error));
        return;
      }

      pending.resolve(message.payload);
    });

    return this.worker;
  }

  private send<T>(message: StegoWorkerRequest) {
    const worker = this.ensureWorker();

    return new Promise<T>((resolve, reject) => {
      this.pending.set(message.requestId, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      worker.postMessage(message);
    });
  }

  private nextRequestId() {
    return `req_${crypto.randomUUID()}`;
  }

  queueSnapshot(payload: QueueSnapshotRequest["payload"]) {
    return this.send<QueueSnapshotResponse["payload"]>({
      type: "QUEUE_SNAPSHOT",
      requestId: this.nextRequestId(),
      payload,
    });
  }

  flushQueue() {
    return this.send<FlushQueueResponse["payload"]>({
      type: "FLUSH_QUEUE",
      requestId: this.nextRequestId(),
    });
  }

  getQueueStatus() {
    return this.send<WorkerQueueStatus>({
      type: "GET_QUEUE_STATUS",
      requestId: this.nextRequestId(),
    } satisfies GetQueueStatusRequest);
  }

  subscribe(listener: QueueStatusListener) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const stegoWorkerClient = new StegoWorkerClient();
