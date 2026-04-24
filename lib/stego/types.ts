export const STEGO_ID_BYTES = 8;
export const STEGO_BITS_PER_PIXEL = 2;
export const STEGO_DATA_PIXELS = (STEGO_ID_BYTES * 8) / STEGO_BITS_PER_PIXEL;
export const STEGO_TOTAL_PIXELS = STEGO_DATA_PIXELS + 2;
export const STEGO_PIXEL_HEIGHT = 1;

export const STEGO_DATA_CHANNEL_OFFSET = 3;
export const STEGO_SENTINEL_BLUE_OFFSET = 3;

export const STEGO_DATA_ONE_MIN = 1;
export const STEGO_DATA_ONE_MAX = 5;
export const STEGO_DATA_ZERO_MIN = -5;
export const STEGO_DATA_ZERO_MAX = -1;
export const STEGO_NEUTRAL_MIN = -1;
export const STEGO_NEUTRAL_MAX = 1;
export const STEGO_SENTINEL_BLUE_MIN = 1;
export const STEGO_SENTINEL_BLUE_MAX = 5;
export const STEGO_SENTINEL_BASE_MATCH_TOLERANCE = 4;
export const STEGO_BORDER_PRIORITY_ROWS = 24;

export type RgbColor = {
  r: number;
  g: number;
  b: number;
};

export type ChannelDeltas = {
  deltaR: number;
  deltaG: number;
  deltaB: number;
};

export type WatermarkPixelStep = {
  x: number;
  role: "sentinel" | "data";
  deltaR: number;
  deltaG: number;
  deltaB: number;
  bits?: string;
  accepted: boolean;
};

export type WatermarkScanMode = "border-first" | "full-image";

export type EncodedWatermark = {
  idBytes: Uint8Array;
  idText: string;
  binary: string;
  baseColor: RgbColor;
  bitPairs: string[];
  pixels: RgbColor[];
  width: number;
  height: typeof STEGO_PIXEL_HEIGHT;
};

export type DecodedWatermark = {
  idBytes: Uint8Array;
  idText: string;
  binary: string;
  baseColor: RgbColor;
  confidence: number;
  imageScale: number;
  row: number;
  startX: number;
  endX: number;
  scanMode: WatermarkScanMode;
  steps: WatermarkPixelStep[];
};

export type WatermarkMatchSummary = {
  idText: string;
  confidence: number;
  imageScale: number;
  row: number;
  startX: number;
};

export type ImageDataLike = {
  width: number;
  height: number;
  data: ArrayLike<number>;
};

export type WatermarkScanDiagnostics = {
  scanMode: WatermarkScanMode;
  rowsScanned: number;
  candidatesChecked: number;
  sentinelCandidates: number;
  matches: number;
  candidateMatches: DecodedWatermark[];
  uniqueMatchIds: string[];
  conflictingIds: boolean;
  topMatches: WatermarkMatchSummary[];
  preferredRows: number;
  scalesTried: number[];
  matchedScale: number | null;
};

export type WatermarkScanResult = {
  match: DecodedWatermark | null;
  diagnostics: WatermarkScanDiagnostics;
};
