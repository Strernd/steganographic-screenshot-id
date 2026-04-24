import type { ChartMetadata } from "@/lib/chart-schema/types";
import type { RgbColor } from "@/lib/stego/types";

export const STEGO_FLUSH_DELAY_MS = 2500;
export const STEGO_GZIP_BATCH_THRESHOLD = 10;
export const STEGO_GZIP_SIZE_THRESHOLD_BYTES = 4096;
export const STEGO_LOOKUP_RETRY_DELAY_MS = 5000;
export const STEGO_DEMO_SCOPE = "demo-local";

export type WorkerQueueStatus = {
  pendingCount: number;
  inflight: boolean;
  flushScheduled: boolean;
  nextFlushAt: number | null;
  gzipSupported: boolean;
  thresholds: {
    flushDelayMs: number;
    gzipBatchThreshold: number;
    gzipSizeThresholdBytes: number;
  };
  lastFlush:
    | {
        ok: true;
        batchSize: number;
        acceptedIds: string[];
        durationMs: number;
        compressed: boolean;
        compressedBytes: number;
        uncompressedBytes: number;
        completedAt: string;
      }
    | {
        ok: false;
        batchSize: number;
        durationMs: number;
        error: string;
        completedAt: string;
      }
    | null;
};

export type QueueSnapshotRequest = {
  type: "QUEUE_SNAPSHOT";
  requestId: string;
  payload: {
    scope: string;
    metadata: ChartMetadata;
    baseColor: RgbColor;
  };
};

export type FlushQueueRequest = {
  type: "FLUSH_QUEUE";
  requestId: string;
};

export type GetQueueStatusRequest = {
  type: "GET_QUEUE_STATUS";
  requestId: string;
};

export type StegoWorkerRequest =
  | QueueSnapshotRequest
  | FlushQueueRequest
  | GetQueueStatusRequest;

export type QueueSnapshotResponse = {
  type: "QUEUE_SNAPSHOT_RESULT";
  requestId: string;
  payload: {
    idText: string;
    idBytes: Uint8Array;
    binary: string;
    dataUrl: string;
    width: number;
    height: number;
    baseColor: RgbColor;
    queuedAt: string;
  };
};

export type FlushQueueResponse = {
  type: "FLUSH_QUEUE_RESULT";
  requestId: string;
  payload: WorkerQueueStatus["lastFlush"];
};

export type GetQueueStatusResponse = {
  type: "GET_QUEUE_STATUS_RESULT";
  requestId: string;
  payload: WorkerQueueStatus;
};

export type QueueStatusEvent = {
  type: "QUEUE_STATUS";
  payload: WorkerQueueStatus;
};

export type WorkerErrorResponse = {
  type: "WORKER_ERROR";
  requestId: string;
  error: string;
};

export type StegoWorkerResponse =
  | QueueSnapshotResponse
  | FlushQueueResponse
  | GetQueueStatusResponse
  | QueueStatusEvent
  | WorkerErrorResponse;
