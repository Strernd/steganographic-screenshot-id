import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  getMemorySnapshotStoreStats,
  memorySnapshotStore,
} from "@/lib/stego/server/memory-snapshot-store";
import { readSnapshotRequestBody } from "@/lib/stego/server/routes";
import {
  createSnapshotRecord,
  snapshotIdToText,
} from "@/lib/stego/server/snapshot-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const { payload, debug } = await readSnapshotRequestBody(request);
    const persisted = payload.snapshots.map((snapshot) =>
      createSnapshotRecord(snapshot),
    );

    await Promise.all(
      persisted.map((snapshot) => memorySnapshotStore.put(snapshot)),
    );

    const completedAt = new Date().toISOString();

    return NextResponse.json(
      {
        accepted: persisted.map((snapshot) => ({
          scope: snapshot.scope,
          id: snapshotIdToText(snapshot.id),
          createdAt: snapshot.createdAt,
          expiresAt: snapshot.expiresAt,
        })),
        timing: {
          startedAt: new Date(startedAt).toISOString(),
          completedAt,
          durationMs: Date.now() - startedAt,
          parseMs: debug.parseMs,
        },
        request: {
          batchSize: persisted.length,
          contentEncoding: debug.contentEncoding,
          compressed: debug.compressed,
          compressedBytes: debug.compressedBytes,
          uncompressedBytes: debug.uncompressedBytes,
        },
        storage: getMemorySnapshotStoreStats(),
      },
      {
        headers: {
          "cache-control": "no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid snapshot batch payload",
          issues: error.issues,
        },
        {
          status: 400,
          headers: {
            "cache-control": "no-store",
          },
        },
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to persist snapshots",
      },
      {
        status: 400,
        headers: {
          "cache-control": "no-store",
        },
      },
    );
  }
}
