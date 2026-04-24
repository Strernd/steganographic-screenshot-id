import {
  SNAPSHOT_CLEANUP_INTERVAL_MS,
  SNAPSHOT_STORAGE_ADAPTER,
  SNAPSHOT_STORAGE_DURABILITY,
  SNAPSHOT_TTL_MS,
  type SnapshotRecord,
  type SnapshotStore,
  snapshotIdToText,
} from "@/lib/stego/server/snapshot-store";

const snapshots = new Map<string, SnapshotRecord>();

let lastCleanupAt = 0;

function getSnapshotKey(scope: string, id: Uint8Array) {
  return `${scope}:${snapshotIdToText(id)}`;
}

function isExpired(snapshot: SnapshotRecord, now = Date.now()) {
  return Date.parse(snapshot.expiresAt) <= now;
}

function cleanupIfNeeded(now = Date.now(), force = false) {
  if (!force && now - lastCleanupAt < SNAPSHOT_CLEANUP_INTERVAL_MS) {
    return;
  }

  for (const [key, snapshot] of snapshots.entries()) {
    if (isExpired(snapshot, now)) {
      snapshots.delete(key);
    }
  }

  lastCleanupAt = now;
}

class MemorySnapshotStore implements SnapshotStore {
  async put(snapshot: SnapshotRecord) {
    cleanupIfNeeded();
    snapshots.set(getSnapshotKey(snapshot.scope, snapshot.id), snapshot);
  }

  async get(scope: string, id: Uint8Array) {
    cleanupIfNeeded();

    const key = getSnapshotKey(scope, id);
    const snapshot = snapshots.get(key);

    if (!snapshot) {
      return null;
    }

    if (isExpired(snapshot)) {
      snapshots.delete(key);
      return null;
    }

    return snapshot;
  }

  cleanupExpired() {
    cleanupIfNeeded(Date.now(), true);
  }
}

export const memorySnapshotStore = new MemorySnapshotStore();

export function getMemorySnapshotStoreStats() {
  cleanupIfNeeded();

  return {
    adapter: SNAPSHOT_STORAGE_ADAPTER,
    durability: SNAPSHOT_STORAGE_DURABILITY,
    ttlMs: SNAPSHOT_TTL_MS,
    cleanupIntervalMs: SNAPSHOT_CLEANUP_INTERVAL_MS,
    liveRecords: snapshots.size,
  };
}
