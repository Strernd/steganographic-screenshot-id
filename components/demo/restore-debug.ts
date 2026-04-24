import type {
  DecodedWatermark,
  WatermarkScanDiagnostics,
  WatermarkScanMode,
} from "@/lib/stego/types";

export type RestoreScanComparison = {
  mode: WatermarkScanMode;
  durationMs: number;
  diagnostics: WatermarkScanDiagnostics;
  idText: string | null;
  confidence: number | null;
  row: number | null;
  startX: number | null;
};

export type RestoreDebugState = {
  inputSize: {
    width: number;
    height: number;
  } | null;
  scanMode: WatermarkScanMode;
  lookupStatus: string;
  error: string | null;
  diagnostics: WatermarkScanDiagnostics | null;
  decoded: DecodedWatermark | null;
  comparison: RestoreScanComparison[];
  restoredDatasetId: string | null;
  ambiguityWarning: string | null;
};
