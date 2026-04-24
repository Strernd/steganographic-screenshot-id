import {
  areSentinelBasesCompatible,
  inferBaseColorFromSentinels,
  isSentinelPixel,
} from "./color.ts";
import { decodeWatermarkPixels } from "./fuzzy-decode.ts";
import {
  STEGO_BORDER_PRIORITY_ROWS,
  STEGO_TOTAL_PIXELS,
  type DecodedWatermark,
  type ImageDataLike,
  type RgbColor,
  type WatermarkScanMode,
  type WatermarkScanResult,
} from "./types.ts";

const MAX_REPORTED_MATCHES = 5;

function getPixel(image: ImageDataLike, x: number, y: number): RgbColor {
  const offset = (y * image.width + x) * 4;

  return {
    r: image.data[offset] ?? 0,
    g: image.data[offset + 1] ?? 0,
    b: image.data[offset + 2] ?? 0,
  };
}

function getRowOrder(height: number, scanMode: WatermarkScanMode) {
  if (scanMode === "full-image") {
    return {
      rows: Array.from({ length: height }, (_, index) => index),
      preferredRows: 0,
    };
  }

  const preferred = new Set<number>();
  const bandSize = Math.min(height, STEGO_BORDER_PRIORITY_ROWS);

  for (let offset = 0; offset < bandSize; offset += 1) {
    preferred.add(offset);
    preferred.add(height - 1 - offset);
  }

  const rows = [...preferred];

  for (let row = 0; row < height; row += 1) {
    if (!preferred.has(row)) {
      rows.push(row);
    }
  }

  return {
    rows,
    preferredRows: preferred.size,
  };
}

export function scanImageForWatermark(input: {
  imageData: ImageDataLike;
  scanMode?: WatermarkScanMode;
}): WatermarkScanResult {
  const scanMode = input.scanMode ?? "border-first";
  const { rows, preferredRows } = getRowOrder(input.imageData.height, scanMode);
  let bestMatch = null;
  let sentinelCandidates = 0;
  let candidatesChecked = 0;
  let matches = 0;
  let rowsVisited = 0;
  const bestMatchById = new Map<string, DecodedWatermark>();

  for (const row of rows) {
    rowsVisited += 1;

    for (
      let startX = 0;
      startX <= input.imageData.width - STEGO_TOTAL_PIXELS;
      startX += 1
    ) {
      candidatesChecked += 1;

      const startPixel = getPixel(input.imageData, startX, row);
      const endPixel = getPixel(
        input.imageData,
        startX + STEGO_TOTAL_PIXELS - 1,
        row,
      );

      if (!areSentinelBasesCompatible(startPixel, endPixel)) {
        continue;
      }

      const baseColor = inferBaseColorFromSentinels(startPixel, endPixel);

      if (
        !isSentinelPixel(startPixel, baseColor) ||
        !isSentinelPixel(endPixel, baseColor)
      ) {
        continue;
      }

      sentinelCandidates += 1;

      const pixels = Array.from({ length: STEGO_TOTAL_PIXELS }, (_, offset) =>
        getPixel(input.imageData, startX + offset, row),
      );
      const match = decodeWatermarkPixels({
        pixels,
        row,
        startX,
        scanMode,
      });

      if (!match) {
        continue;
      }

      matches += 1;
      const previous = bestMatchById.get(match.idText);

      if (!previous || match.confidence > previous.confidence) {
        bestMatchById.set(match.idText, match);
      }

      if (!bestMatch || match.confidence > bestMatch.confidence) {
        bestMatch = match;
      }

      const uniqueMatchIds = [...bestMatchById.keys()].sort();
      const candidateMatches = [...bestMatchById.values()].sort(
        (left, right) => right.confidence - left.confidence,
      );
      const topMatches = [...bestMatchById.values()]
        .sort((left, right) => right.confidence - left.confidence)
        .slice(0, MAX_REPORTED_MATCHES)
        .map((entry) => ({
          idText: entry.idText,
          confidence: entry.confidence,
          imageScale: entry.imageScale,
          row: entry.row,
          startX: entry.startX,
        }));

      if (match.confidence >= 0.99) {
        return {
          match,
          diagnostics: {
            scanMode,
            rowsScanned: rowsVisited,
            candidatesChecked,
            sentinelCandidates,
            matches,
            candidateMatches,
            uniqueMatchIds,
            conflictingIds: uniqueMatchIds.length > 1,
            topMatches,
            preferredRows,
            scalesTried: [1],
            matchedScale: 1,
          },
        };
      }
    }
  }

  const uniqueMatchIds = [...bestMatchById.keys()].sort();
  const candidateMatches = [...bestMatchById.values()].sort(
    (left, right) => right.confidence - left.confidence,
  );
  const topMatches = [...bestMatchById.values()]
    .sort((left, right) => right.confidence - left.confidence)
    .slice(0, MAX_REPORTED_MATCHES)
    .map((entry) => ({
      idText: entry.idText,
      confidence: entry.confidence,
      imageScale: entry.imageScale,
      row: entry.row,
      startX: entry.startX,
    }));

  return {
    match: bestMatch,
    diagnostics: {
      scanMode,
      rowsScanned: rowsVisited,
      candidatesChecked,
      sentinelCandidates,
      matches,
      candidateMatches,
      uniqueMatchIds,
      conflictingIds: uniqueMatchIds.length > 1,
      topMatches,
      preferredRows,
      scalesTried: [1],
      matchedScale: bestMatch?.imageScale ?? null,
    },
  };
}
