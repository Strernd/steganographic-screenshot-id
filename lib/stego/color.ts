import {
  STEGO_DATA_CHANNEL_OFFSET,
  STEGO_DATA_ONE_MAX,
  STEGO_DATA_ONE_MIN,
  STEGO_DATA_ZERO_MAX,
  STEGO_DATA_ZERO_MIN,
  STEGO_NEUTRAL_MAX,
  STEGO_NEUTRAL_MIN,
  STEGO_SENTINEL_BASE_MATCH_TOLERANCE,
  STEGO_SENTINEL_BLUE_MAX,
  STEGO_SENTINEL_BLUE_MIN,
  STEGO_SENTINEL_BLUE_OFFSET,
  type ChannelDeltas,
  type RgbColor,
} from "./types.ts";

export function clampChannel(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function normalizeColor(color: RgbColor): RgbColor {
  return {
    r: clampChannel(color.r),
    g: clampChannel(color.g),
    b: clampChannel(color.b),
  };
}

export function getBitOffset(bit: "0" | "1") {
  return bit === "1" ? STEGO_DATA_CHANNEL_OFFSET : -STEGO_DATA_CHANNEL_OFFSET;
}

export function createDataPixel(baseColor: RgbColor, bits: string): RgbColor {
  if (!/^[01]{2}$/u.test(bits)) {
    throw new Error("Data pixels require exactly two bits.");
  }

  const base = normalizeColor(baseColor);

  return {
    r: clampChannel(base.r + getBitOffset(bits[0] as "0" | "1")),
    g: clampChannel(base.g + getBitOffset(bits[1] as "0" | "1")),
    b: base.b,
  };
}

export function createSentinelPixel(baseColor: RgbColor): RgbColor {
  const base = normalizeColor(baseColor);

  return {
    r: base.r,
    g: base.g,
    b: clampChannel(base.b + STEGO_SENTINEL_BLUE_OFFSET),
  };
}

export function getColorDeltas(pixel: RgbColor, baseColor: RgbColor): ChannelDeltas {
  return {
    deltaR: pixel.r - baseColor.r,
    deltaG: pixel.g - baseColor.g,
    deltaB: pixel.b - baseColor.b,
  };
}

export function isNeutralDelta(delta: number) {
  return delta >= STEGO_NEUTRAL_MIN && delta <= STEGO_NEUTRAL_MAX;
}

export function isSentinelBlueDelta(delta: number) {
  return delta >= STEGO_SENTINEL_BLUE_MIN && delta <= STEGO_SENTINEL_BLUE_MAX;
}

export function decodeChannelBit(delta: number) {
  if (delta >= STEGO_DATA_ONE_MIN && delta <= STEGO_DATA_ONE_MAX) {
    return 1;
  }

  if (delta >= STEGO_DATA_ZERO_MIN && delta <= STEGO_DATA_ZERO_MAX) {
    return 0;
  }

  return null;
}

export function isSentinelPixel(pixel: RgbColor, baseColor: RgbColor) {
  const deltas = getColorDeltas(pixel, baseColor);

  return (
    isNeutralDelta(deltas.deltaR) &&
    isNeutralDelta(deltas.deltaG) &&
    isSentinelBlueDelta(deltas.deltaB)
  );
}

export function inferBaseColorFromSentinels(
  startPixel: RgbColor,
  endPixel: RgbColor,
): RgbColor {
  return normalizeColor({
    r: (startPixel.r + endPixel.r) / 2,
    g: (startPixel.g + endPixel.g) / 2,
    b:
      (startPixel.b -
        STEGO_SENTINEL_BLUE_OFFSET +
        endPixel.b -
        STEGO_SENTINEL_BLUE_OFFSET) /
      2,
  });
}

export function adjustedSentinelBase(pixel: RgbColor): RgbColor {
  return normalizeColor({
    r: pixel.r,
    g: pixel.g,
    b: pixel.b - STEGO_SENTINEL_BLUE_OFFSET,
  });
}

export function areSentinelBasesCompatible(
  startPixel: RgbColor,
  endPixel: RgbColor,
) {
  const startBase = adjustedSentinelBase(startPixel);
  const endBase = adjustedSentinelBase(endPixel);

  return (
    Math.abs(startBase.r - endBase.r) <= STEGO_SENTINEL_BASE_MATCH_TOLERANCE &&
    Math.abs(startBase.g - endBase.g) <= STEGO_SENTINEL_BASE_MATCH_TOLERANCE &&
    Math.abs(startBase.b - endBase.b) <= STEGO_SENTINEL_BASE_MATCH_TOLERANCE
  );
}

function scoreWithinBand(
  value: number,
  minimum: number,
  maximum: number,
  target: number,
) {
  if (value < minimum || value > maximum) {
    return 0;
  }

  return 1 - Math.min(Math.abs(value - target) / ((maximum - minimum) / 2), 1);
}

export function scoreNeutralDelta(delta: number) {
  return scoreWithinBand(delta, STEGO_NEUTRAL_MIN, STEGO_NEUTRAL_MAX, 0);
}

export function scorePositiveDelta(delta: number) {
  return scoreWithinBand(
    delta,
    STEGO_SENTINEL_BLUE_MIN,
    STEGO_SENTINEL_BLUE_MAX,
    STEGO_SENTINEL_BLUE_OFFSET,
  );
}

export function scoreBitDelta(delta: number) {
  if (delta >= STEGO_DATA_ONE_MIN && delta <= STEGO_DATA_ONE_MAX) {
    return scoreWithinBand(delta, STEGO_DATA_ONE_MIN, STEGO_DATA_ONE_MAX, 3);
  }

  if (delta >= STEGO_DATA_ZERO_MIN && delta <= STEGO_DATA_ZERO_MAX) {
    return scoreWithinBand(delta, STEGO_DATA_ZERO_MIN, STEGO_DATA_ZERO_MAX, -3);
  }

  return 0;
}
