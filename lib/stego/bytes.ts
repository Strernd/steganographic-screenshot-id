export function assertByteLength(
  bytes: Uint8Array,
  length: number,
  label = "Byte array",
) {
  if (bytes.length !== length) {
    throw new Error(`${label} must be exactly ${length} bytes.`);
  }
}

export function bytesEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }

  return true;
}

export function bytesToBinaryString(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(2).padStart(8, "0")).join(
    "",
  );
}

export function binaryStringToBytes(binary: string) {
  if (binary.length === 0 || binary.length % 8 !== 0 || /[^01]/u.test(binary)) {
    throw new Error("Binary strings must contain only 0/1 values in 8-bit groups.");
  }

  const bytes = new Uint8Array(binary.length / 8);

  for (let index = 0; index < binary.length; index += 8) {
    bytes[index / 8] = Number.parseInt(binary.slice(index, index + 8), 2);
  }

  return bytes;
}

export function bytesToBitPairs(bytes: Uint8Array) {
  const binary = bytesToBinaryString(bytes);
  const pairs: string[] = [];

  for (let index = 0; index < binary.length; index += 2) {
    pairs.push(binary.slice(index, index + 2));
  }

  return pairs;
}

export function bitPairsToBytes(bitPairs: readonly string[]) {
  if (bitPairs.length === 0 || bitPairs.some((pair) => !/^[01]{2}$/u.test(pair))) {
    throw new Error("Bit pairs must be non-empty two-bit strings.");
  }

  return binaryStringToBytes(bitPairs.join(""));
}

function bytesToBinaryText(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
}

export function bytesToBase64(bytes: Uint8Array) {
  return btoa(bytesToBinaryText(bytes));
}

export function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export function bytesToBase64Url(bytes: Uint8Array) {
  return bytesToBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/u, "");
}

export function base64UrlToBytes(base64Url: string) {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);

  return base64ToBytes(`${normalized}${padding}`);
}
