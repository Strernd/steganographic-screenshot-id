import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  getMemorySnapshotStoreStats,
  memorySnapshotStore,
} from "@/lib/stego/server/memory-snapshot-store";
import { parseSnapshotLookupParams } from "@/lib/stego/server/routes";
import { snapshotIdToText } from "@/lib/stego/server/snapshot-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/snapshots/[scope]/[id]">,
) {
  try {
    const params = await context.params;
    const { scope, id, idText } = parseSnapshotLookupParams(params);
    const snapshot = await memorySnapshotStore.get(scope, id);

    if (!snapshot) {
      return NextResponse.json(
        {
          error: "Snapshot not found",
          scope,
          id: idText,
          storage: getMemorySnapshotStoreStats(),
        },
        {
          status: 404,
          headers: {
            "cache-control": "no-store",
          },
        },
      );
    }

    return NextResponse.json(
      {
        scope: snapshot.scope,
        id: snapshotIdToText(snapshot.id),
        metadata: snapshot.metadata,
        storage: {
          ...getMemorySnapshotStoreStats(),
          createdAt: snapshot.createdAt,
          expiresAt: snapshot.expiresAt,
        },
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
          error: "Invalid snapshot lookup parameters",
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
          error instanceof Error ? error.message : "Unable to resolve snapshot",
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
