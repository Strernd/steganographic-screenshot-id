import type { ChartMetadata } from "@/lib/chart-schema/types";
import {
  snapshotIdFromText as decodeSnapshotIdText,
  snapshotIdToText as encodeSnapshotIdText,
} from "@/lib/stego/id";

export const SNAPSHOT_TTL_MS = 60 * 60 * 1000;
export const SNAPSHOT_CLEANUP_INTERVAL_MS = 60 * 1000;
export const SNAPSHOT_STORAGE_ADAPTER = "memory";
export const SNAPSHOT_STORAGE_DURABILITY =
  "Ephemeral single-process storage. Suitable for local development, not multi-instance production.";

export type SnapshotRecord = {
  scope: string;
  id: Uint8Array;
  metadata: ChartMetadata;
  createdAt: string;
  expiresAt: string;
};

export interface SnapshotStore {
  put(snapshot: SnapshotRecord): Promise<void>;
  get(scope: string, id: Uint8Array): Promise<SnapshotRecord | null>;
  cleanupExpired(): void;
}

export function snapshotIdToText(id: Uint8Array) {
  return encodeSnapshotIdText(id);
}

export function snapshotIdFromText(id: string) {
  return decodeSnapshotIdText(id);
}

export function createSnapshotRecord(input: {
  scope: string;
  id: Uint8Array;
  metadata: ChartMetadata;
  createdAt?: Date;
}) {
  const createdAt = input.createdAt ?? new Date();

  return {
    scope: input.scope,
    id: input.id,
    metadata: input.metadata,
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + SNAPSHOT_TTL_MS).toISOString(),
  } satisfies SnapshotRecord;
}
