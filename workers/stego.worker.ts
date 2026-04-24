/// <reference lib="webworker" />

import { createWatermarkBmp } from "@/lib/stego/bmp.ts";
import { createSnapshotId } from "@/lib/stego/id.ts";
import type { ChartMetadata } from "@/lib/chart-schema/types";
import {
  STEGO_FLUSH_DELAY_MS,
  STEGO_GZIP_BATCH_THRESHOLD,
  STEGO_GZIP_SIZE_THRESHOLD_BYTES,
  type StegoWorkerRequest,
  type StegoWorkerResponse,
  type WorkerQueueStatus,
} from "./messages";

type QueuedSnapshot = {
  scope: string;
  idText: string;
  metadata: ChartMetadata;
};

const queue = new Map<string, QueuedSnapshot>();

let flushTimer: number | null = null;
let nextFlushAt: number | null = null;
let inflight = false;
let lastFlush: WorkerQueueStatus["lastFlush"] = null;

function post(message: StegoWorkerResponse) {
  self.postMessage(message);
}

function getQueueStatus(): WorkerQueueStatus {
  return {
    pendingCount: queue.size,
    inflight,
    flushScheduled: flushTimer !== null,
    nextFlushAt,
    gzipSupported: typeof CompressionStream !== "undefined",
    thresholds: {
      flushDelayMs: STEGO_FLUSH_DELAY_MS,
      gzipBatchThreshold: STEGO_GZIP_BATCH_THRESHOLD,
      gzipSizeThresholdBytes: STEGO_GZIP_SIZE_THRESHOLD_BYTES,
    },
    lastFlush,
  };
}

function broadcastQueueStatus() {
  post({
    type: "QUEUE_STATUS",
    payload: getQueueStatus(),
  });
}

function ensureFlushScheduled() {
  if (queue.size === 0 || flushTimer !== null) {
    return;
  }

  nextFlushAt = Date.now() + STEGO_FLUSH_DELAY_MS;
  flushTimer = self.setTimeout(() => {
    flushTimer = null;
    nextFlushAt = null;
    void flushQueue();
  }, STEGO_FLUSH_DELAY_MS);
  broadcastQueueStatus();
}

async function gzipText(text: string) {
  if (typeof CompressionStream === "undefined") {
    return null;
  }

  const stream = new CompressionStream("gzip");
  const writer = stream.writable.getWriter();
  await writer.write(new TextEncoder().encode(text));
  await writer.close();

  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

async function flushQueue() {
  if (inflight) {
    return lastFlush;
  }

  if (queue.size === 0) {
    broadcastQueueStatus();
    return lastFlush;
  }

  inflight = true;
  broadcastQueueStatus();

  const startedAt = Date.now();
  const snapshots = Array.from(queue.values());
  const payload = {
    snapshots: snapshots.map((snapshot) => ({
      scope: snapshot.scope,
      id: snapshot.idText,
      metadata: snapshot.metadata,
    })),
  };
  const json = JSON.stringify(payload);
  let body: BodyInit = json;
  let compressed = false;
  let compressedBytes = json.length;
  const headers = new Headers({
    "content-type": "application/json",
  });

  try {
    if (
      snapshots.length >= STEGO_GZIP_BATCH_THRESHOLD ||
      json.length >= STEGO_GZIP_SIZE_THRESHOLD_BYTES
    ) {
      const gzipped = await gzipText(json);

      if (gzipped) {
        body = gzipped;
        compressed = true;
        compressedBytes = gzipped.byteLength;
        headers.set("content-encoding", "gzip");
      }
    }

    const response = await fetch("/api/snapshots/batch", {
      method: "POST",
      headers,
      body,
    });
    const result = (await response.json()) as {
      accepted?: Array<{ id: string }>;
      error?: string;
      request?: {
        compressed?: boolean;
        compressedBytes?: number;
        uncompressedBytes?: number;
      };
      timing?: {
        durationMs?: number;
      };
    };

    if (!response.ok) {
      throw new Error(result.error ?? "Snapshot batch flush failed.");
    }

    for (const snapshot of snapshots) {
      queue.delete(snapshot.idText);
    }

    lastFlush = {
      ok: true,
      batchSize: snapshots.length,
      acceptedIds: result.accepted?.map((item) => item.id) ?? [],
      durationMs: result.timing?.durationMs ?? Date.now() - startedAt,
      compressed: result.request?.compressed ?? compressed,
      compressedBytes: result.request?.compressedBytes ?? compressedBytes,
      uncompressedBytes: result.request?.uncompressedBytes ?? json.length,
      completedAt: new Date().toISOString(),
    };

    return lastFlush;
  } catch (error) {
    lastFlush = {
      ok: false,
      batchSize: snapshots.length,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : "Snapshot batch flush failed.",
      completedAt: new Date().toISOString(),
    };

    return lastFlush;
  } finally {
    inflight = false;
    broadcastQueueStatus();

    if (queue.size > 0) {
      ensureFlushScheduled();
    }
  }
}

self.addEventListener("message", (event: MessageEvent<StegoWorkerRequest>) => {
  void (async () => {
    const message = event.data;

    try {
      if (message.type === "QUEUE_SNAPSHOT") {
        const idBytes = createSnapshotId();
        const queuedAt = new Date().toISOString();
        const encoded = createWatermarkBmp({
          idBytes,
          baseColor: message.payload.baseColor,
        });

        queue.set(encoded.idText, {
          scope: message.payload.scope,
          idText: encoded.idText,
          metadata: message.payload.metadata,
        });
        ensureFlushScheduled();

        post({
          type: "QUEUE_SNAPSHOT_RESULT",
          requestId: message.requestId,
          payload: {
            idText: encoded.idText,
            idBytes: encoded.idBytes,
            binary: encoded.binary,
            dataUrl: encoded.dataUrl,
            width: encoded.width,
            height: encoded.height,
            baseColor: encoded.baseColor,
            queuedAt,
          },
        });
        return;
      }

      if (message.type === "FLUSH_QUEUE") {
        const result = await flushQueue();

        post({
          type: "FLUSH_QUEUE_RESULT",
          requestId: message.requestId,
          payload: result,
        });
        return;
      }

      post({
        type: "GET_QUEUE_STATUS_RESULT",
        requestId: message.requestId,
        payload: getQueueStatus(),
      });
    } catch (error) {
      post({
        type: "WORKER_ERROR",
        requestId: message.requestId,
        error: error instanceof Error ? error.message : "Worker request failed.",
      });
    }
  })();
});
