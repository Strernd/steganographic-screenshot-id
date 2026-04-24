import { gunzipSync } from "node:zlib";

import { z } from "zod";

import { chartMetadataSchema } from "@/lib/chart-schema/zod";
import {
  snapshotIdFromText,
  snapshotIdToText,
} from "@/lib/stego/server/snapshot-store";

const scopeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9_-]*$/u, {
    message:
      "Scope must start with a lowercase letter or number and only contain lowercase letters, numbers, underscores, and hyphens.",
  });

const snapshotIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{11}$/u, {
    message: "Snapshot IDs must be 11-character base64url strings.",
  })
  .refine((value) => snapshotIdFromText(value).length === 8, {
    message: "Snapshot IDs must decode to exactly 8 bytes.",
  });

const snapshotBatchItemSchema = z
  .object({
    scope: scopeSchema,
    id: snapshotIdSchema,
    metadata: chartMetadataSchema,
  })
  .strict();

const snapshotBatchEnvelopeSchema = z
  .object({
    snapshots: z.array(snapshotBatchItemSchema).min(1),
  })
  .strict();

function parseJsonBuffer(buffer: Buffer) {
  const text = buffer.toString("utf8");

  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : "Invalid JSON payload",
    );
  }
}

export async function readSnapshotRequestBody(request: Request) {
  const encoding = request.headers.get("content-encoding");
  const startedAt = Date.now();
  const compressed = encoding === "gzip";
  const rawBody = Buffer.from(await request.arrayBuffer());
  const body = compressed ? gunzipSync(rawBody) : rawBody;
  const parsed = parseJsonBuffer(body);
  const normalized = Array.isArray(parsed) ? { snapshots: parsed } : parsed;
  const payload = snapshotBatchEnvelopeSchema.parse(normalized);

  return {
    payload: {
      snapshots: payload.snapshots.map((snapshot) => {
        const id = snapshotIdFromText(snapshot.id);

        return {
          scope: snapshot.scope,
          id,
          metadata: snapshot.metadata,
        };
      }),
    },
    debug: {
      contentEncoding: encoding ?? "identity",
      compressed,
      compressedBytes: rawBody.byteLength,
      uncompressedBytes: body.byteLength,
      parseMs: Date.now() - startedAt,
    },
  };
}

export function parseSnapshotLookupParams(input: {
  scope: string;
  id: string;
}) {
  const scope = scopeSchema.parse(input.scope);
  const idText = snapshotIdSchema.parse(input.id);
  const id = snapshotIdFromText(idText);

  return {
    scope,
    id,
    idText: snapshotIdToText(id),
  };
}
