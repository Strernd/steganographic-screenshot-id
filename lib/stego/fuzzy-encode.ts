import { bytesToBinaryString, bytesToBitPairs } from "./bytes.ts";
import { createDataPixel, createSentinelPixel, normalizeColor } from "./color.ts";
import { snapshotIdToText } from "./id.ts";
import {
  STEGO_DATA_PIXELS,
  STEGO_ID_BYTES,
  STEGO_PIXEL_HEIGHT,
  type EncodedWatermark,
  type RgbColor,
} from "./types.ts";

export function encodeWatermark(input: {
  idBytes: Uint8Array;
  baseColor: RgbColor;
}): EncodedWatermark {
  if (input.idBytes.length !== STEGO_ID_BYTES) {
    throw new Error(`Watermark IDs must be exactly ${STEGO_ID_BYTES} bytes.`);
  }

  const idBytes = new Uint8Array(input.idBytes);
  const baseColor = normalizeColor(input.baseColor);
  const bitPairs = bytesToBitPairs(idBytes);

  if (bitPairs.length !== STEGO_DATA_PIXELS) {
    throw new Error(`Watermark payloads must expand to ${STEGO_DATA_PIXELS} pixels.`);
  }

  const pixels = [
    createSentinelPixel(baseColor),
    ...bitPairs.map((bits) => createDataPixel(baseColor, bits)),
    createSentinelPixel(baseColor),
  ];

  return {
    idBytes,
    idText: snapshotIdToText(idBytes),
    binary: bytesToBinaryString(idBytes),
    baseColor,
    bitPairs,
    pixels,
    width: pixels.length,
    height: STEGO_PIXEL_HEIGHT,
  };
}
