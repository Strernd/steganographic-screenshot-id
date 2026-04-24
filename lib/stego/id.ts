import { assertByteLength, base64UrlToBytes, bytesToBase64Url } from "./bytes.ts";
import { STEGO_ID_BYTES } from "./types.ts";

export const SNAPSHOT_ID_TEXT_LENGTH = 11;

export type RandomByteSource = (target: Uint8Array) => Uint8Array | void;

function fillRandomBytes(target: Uint8Array) {
  crypto.getRandomValues(target);
  return target;
}

export function createSnapshotId(randomByteSource: RandomByteSource = fillRandomBytes) {
  const id = new Uint8Array(STEGO_ID_BYTES);
  const generated = randomByteSource(id);

  assertByteLength(generated instanceof Uint8Array ? generated : id, STEGO_ID_BYTES, "Snapshot ID");

  return generated instanceof Uint8Array ? generated : id;
}

export function snapshotIdToText(id: Uint8Array) {
  assertByteLength(id, STEGO_ID_BYTES, "Snapshot ID");
  return bytesToBase64Url(id);
}

export function snapshotIdFromText(text: string) {
  const id = base64UrlToBytes(text);

  assertByteLength(id, STEGO_ID_BYTES, "Snapshot ID");

  return id;
}
