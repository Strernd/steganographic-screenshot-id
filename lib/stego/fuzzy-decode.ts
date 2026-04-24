import { bitPairsToBytes, bytesToBinaryString } from "./bytes.ts";
import {
  areSentinelBasesCompatible,
  decodeChannelBit,
  getColorDeltas,
  inferBaseColorFromSentinels,
  isNeutralDelta,
  isSentinelPixel,
  scoreBitDelta,
  scoreNeutralDelta,
  scorePositiveDelta,
} from "./color.ts";
import { snapshotIdToText } from "./id.ts";
import {
  STEGO_TOTAL_PIXELS,
  type DecodedWatermark,
  type RgbColor,
  type WatermarkPixelStep,
  type WatermarkScanMode,
} from "./types.ts";

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function decodeWatermarkPixels(input: {
  pixels: readonly RgbColor[];
  row?: number;
  startX?: number;
  scanMode?: WatermarkScanMode;
  imageScale?: number;
}): DecodedWatermark | null {
  if (input.pixels.length !== STEGO_TOTAL_PIXELS) {
    throw new Error(`Watermark candidates must contain ${STEGO_TOTAL_PIXELS} pixels.`);
  }

  const row = input.row ?? 0;
  const startX = input.startX ?? 0;
  const scanMode = input.scanMode ?? "full-image";
  const imageScale = input.imageScale ?? 1;
  const startPixel = input.pixels[0];
  const endPixel = input.pixels[input.pixels.length - 1];

  if (!areSentinelBasesCompatible(startPixel, endPixel)) {
    return null;
  }

  const baseColor = inferBaseColorFromSentinels(startPixel, endPixel);
  const steps: WatermarkPixelStep[] = [];
  const scores: number[] = [];

  const startDeltas = getColorDeltas(startPixel, baseColor);
  const startAccepted = isSentinelPixel(startPixel, baseColor);
  steps.push({
    x: startX,
    role: "sentinel",
    accepted: startAccepted,
    ...startDeltas,
  });
  scores.push(
    average([
      scoreNeutralDelta(startDeltas.deltaR),
      scoreNeutralDelta(startDeltas.deltaG),
      scorePositiveDelta(startDeltas.deltaB),
    ]),
  );

  if (!startAccepted) {
    return null;
  }

  const bitPairs: string[] = [];

  for (let index = 0; index < input.pixels.length - 2; index += 1) {
    const pixel = input.pixels[index + 1];
    const deltas = getColorDeltas(pixel, baseColor);
    const redBit = decodeChannelBit(deltas.deltaR);
    const greenBit = decodeChannelBit(deltas.deltaG);
    const accepted =
      redBit !== null && greenBit !== null && isNeutralDelta(deltas.deltaB);
    const bits =
      redBit === null || greenBit === null ? undefined : `${redBit}${greenBit}`;

    steps.push({
      x: startX + index + 1,
      role: "data",
      accepted,
      bits,
      ...deltas,
    });

    scores.push(
      average([
        scoreBitDelta(deltas.deltaR),
        scoreBitDelta(deltas.deltaG),
        scoreNeutralDelta(deltas.deltaB),
      ]),
    );

    if (!accepted || !bits) {
      return null;
    }

    bitPairs.push(bits);
  }

  const endDeltas = getColorDeltas(endPixel, baseColor);
  const endAccepted = isSentinelPixel(endPixel, baseColor);
  steps.push({
    x: startX + input.pixels.length - 1,
    role: "sentinel",
    accepted: endAccepted,
    ...endDeltas,
  });
  scores.push(
    average([
      scoreNeutralDelta(endDeltas.deltaR),
      scoreNeutralDelta(endDeltas.deltaG),
      scorePositiveDelta(endDeltas.deltaB),
    ]),
  );

  if (!endAccepted) {
    return null;
  }

  const idBytes = bitPairsToBytes(bitPairs);

  return {
    idBytes,
    idText: snapshotIdToText(idBytes),
    binary: bytesToBinaryString(idBytes),
    baseColor,
    confidence: average(scores),
    imageScale,
    row,
    startX,
    endX: startX + input.pixels.length - 1,
    scanMode,
    steps,
  };
}
