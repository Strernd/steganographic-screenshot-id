"use client";

import {
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  ImageUp,
  LoaderCircle,
  ScanSearch,
  TimerReset,
  Upload,
} from "lucide-react";

import { ChartRenderer } from "@/components/charts/chart-renderer";
import { MetadataPanel } from "@/components/demo/metadata-panel";
import type { RestoreDebugState } from "@/components/demo/restore-debug";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDatasetById } from "@/data";
import type { ChartMetadata } from "@/lib/chart-schema/types";
import { scanImageForWatermark } from "@/lib/stego/scan";
import type {
  DecodedWatermark,
  WatermarkScanDiagnostics,
  WatermarkScanMode,
} from "@/lib/stego/types";
import { STEGO_LOOKUP_RETRY_DELAY_MS } from "@/workers/messages";

type ScreenshotRestoreProps = {
  scope: string;
  onDebugChange?: (state: RestoreDebugState) => void;
};

function formatBytes(bytes: Uint8Array | null) {
  if (!bytes) {
    return "n/a";
  }

  return Array.from(bytes, (value) => value.toString().padStart(3, " ")).join(
    " ",
  );
}

function delay(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function blobToImageData(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  if (!context) {
    throw new Error("Unable to create a readable canvas for the screenshot.");
  }

  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function getAlternateScanMode(scanMode: WatermarkScanMode): WatermarkScanMode {
  return scanMode === "border-first" ? "full-image" : "border-first";
}

function getUniqueMatchedIds(
  scans: Array<{
    result: {
      match: DecodedWatermark | null;
    };
  }>,
) {
  return [...new Set(scans.map((entry) => entry.result.match?.idText).filter(Boolean))];
}

function getCandidateMatches(
  scans: Array<{
    result: {
      match: DecodedWatermark | null;
      diagnostics: WatermarkScanDiagnostics;
    };
  }>,
) {
  const bestById = new Map<string, DecodedWatermark>();

  for (const scan of scans) {
    for (const match of scan.result.diagnostics.candidateMatches) {
      const previous = bestById.get(match.idText);

      if (!previous || match.confidence > previous.confidence) {
        bestById.set(match.idText, match);
      }
    }

    if (scan.result.match) {
      const previous = bestById.get(scan.result.match.idText);

      if (!previous || scan.result.match.confidence > previous.confidence) {
        bestById.set(scan.result.match.idText, scan.result.match);
      }
    }
  }

  return [...bestById.values()].sort(
    (left, right) => right.confidence - left.confidence,
  );
}

function runScan(imageData: ImageData, mode: WatermarkScanMode) {
  const startedAt = performance.now();
  const result = scanImageForWatermark({
    imageData,
    scanMode: mode,
  });

  return {
    mode,
    durationMs: performance.now() - startedAt,
    result,
  };
}

async function resolveSnapshotWithRetry(scope: string, idText: string) {
  try {
    const response = await fetch(`/api/snapshots/${scope}/${idText}`, {
      cache: "no-store",
    });
    const body = (await response.json()) as {
      error?: string;
      metadata?: ChartMetadata;
    };

    if (!response.ok) {
      throw new Error(body.error ?? "Unable to resolve snapshot.");
    }

    if (!body.metadata) {
      throw new Error("Snapshot response was missing metadata.");
    }

    return body.metadata;
  } catch {
    await delay(STEGO_LOOKUP_RETRY_DELAY_MS);

    const response = await fetch(`/api/snapshots/${scope}/${idText}`, {
      cache: "no-store",
    });
    const body = (await response.json()) as {
      error?: string;
      metadata?: ChartMetadata;
    };

    if (!response.ok) {
      throw new Error(body.error ?? "Unable to resolve snapshot.");
    }

    if (!body.metadata) {
      throw new Error("Snapshot response was missing metadata.");
    }

    return body.metadata;
  }
}

export function ScreenshotRestore({
  scope,
  onDebugChange,
}: ScreenshotRestoreProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastBlobRef = useRef<Blob | null>(null);
  const [scanMode, setScanMode] = useState<WatermarkScanMode>("border-first");
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<DecodedWatermark | null>(null);
  const [diagnostics, setDiagnostics] =
    useState<WatermarkScanDiagnostics | null>(null);
  const [comparison, setComparison] = useState<RestoreDebugState["comparison"]>(
    [],
  );
  const [inputSize, setInputSize] = useState<RestoreDebugState["inputSize"]>(
    null,
  );
  const [restoredMetadata, setRestoredMetadata] =
    useState<ChartMetadata | null>(null);
  const [ambiguityWarning, setAmbiguityWarning] = useState<string | null>(null);
  const [lookupStatus, setLookupStatus] = useState("Awaiting screenshot");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    onDebugChange?.({
      inputSize,
      scanMode,
      lookupStatus,
      error,
      diagnostics,
      decoded,
      comparison,
      restoredDatasetId: restoredMetadata?.datasetId ?? null,
      ambiguityWarning,
    });
  }, [
    ambiguityWarning,
    comparison,
    decoded,
    diagnostics,
    error,
    inputSize,
    lookupStatus,
    onDebugChange,
    restoredMetadata?.datasetId,
    scanMode,
  ]);

  async function processBlob(
    blob: Blob,
    requestedScanMode: WatermarkScanMode = scanMode,
  ) {
    lastBlobRef.current = blob;
    setIsScanning(true);
    setScanMode(requestedScanMode);
    setError(null);
    setDecoded(null);
    setDiagnostics(null);
    setComparison([]);
    setInputSize(null);
    setRestoredMetadata(null);
    setAmbiguityWarning(null);
    setLookupStatus("Scanning screenshot");

    const nextPreviewUrl = URL.createObjectURL(blob);

    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }

      return nextPreviewUrl;
    });

    try {
      const imageData = await blobToImageData(blob);
      const primaryScan = runScan(imageData, requestedScanMode);
      const alternateScan = runScan(
        imageData,
        getAlternateScanMode(requestedScanMode),
      );
      const result = primaryScan.result;

      setInputSize({
        width: imageData.width,
        height: imageData.height,
      });
      setDiagnostics(result.diagnostics);
      setComparison(
        [primaryScan, alternateScan]
          .sort((left, right) => left.mode.localeCompare(right.mode))
          .map((entry) => ({
            mode: entry.mode,
            durationMs: entry.durationMs,
            diagnostics: entry.result.diagnostics,
            idText: entry.result.match?.idText ?? null,
            confidence: entry.result.match?.confidence ?? null,
            row: entry.result.match?.row ?? null,
            startX: entry.result.match?.startX ?? null,
          })),
      );

      const matchedIds = getUniqueMatchedIds([primaryScan, alternateScan]);
      const candidateMatches = getCandidateMatches([primaryScan, alternateScan]);

      if (!result.match) {
        throw new Error("No valid watermark was found in this screenshot.");
      }

      if (result.diagnostics.conflictingIds) {
        const ids = result.diagnostics.topMatches
          .map((entry) => entry.idText)
          .slice(0, 3)
          .join(", ");

        setAmbiguityWarning(
          `The scanner found multiple distinct candidate IDs (${ids}). Using the highest-confidence match from ${requestedScanMode}.`,
        );
      }

      if (matchedIds.length > 1) {
        setAmbiguityWarning(
          `Scan modes disagree on the decoded snapshot ID (${matchedIds.join(", ")}). Using the ${requestedScanMode} result.`,
        );
      }

      if (!result.diagnostics.conflictingIds && result.diagnostics.matches > 1) {
        setAmbiguityWarning(
          `The scanner found ${result.diagnostics.matches} candidate reads, but they all resolved to the same snapshot ID.`,
        );
      } else if (!result.diagnostics.conflictingIds && matchedIds.length <= 1 && result.match.confidence < 0.75) {
        setAmbiguityWarning(
          `The decoded snapshot ID is consistent across scan modes, but the confidence is only ${result.match.confidence.toFixed(3)}.`,
        );
      }

      let resolved = false;
      let lastError: Error | null = null;

      for (const candidate of candidateMatches) {
        setLookupStatus(`Decoded ${candidate.idText}, resolving snapshot`);

        try {
          const metadata = await resolveSnapshotWithRetry(scope, candidate.idText);

          setDecoded(candidate);
          startTransition(() => {
            setRestoredMetadata(metadata);
          });

          if (candidateMatches.length > 1) {
            setAmbiguityWarning(
              `Multiple candidate IDs were detected (${candidateMatches.map((match) => match.idText).join(", ")}). Restored the first snapshot that resolved from storage: ${candidate.idText}.`,
            );
          }

          setLookupStatus("Snapshot resolved");
          resolved = true;
          break;
        } catch (error) {
          lastError =
            error instanceof Error
              ? error
              : new Error("Unable to resolve snapshot.");
        }
      }

      if (!resolved) {
        throw lastError ?? new Error("Unable to resolve any decoded snapshot ID.");
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to scan the screenshot.",
      );
      setLookupStatus("Restore failed");
    } finally {
      setIsScanning(false);
    }
  }

  const handleClipboardPaste = useEffectEvent((event: ClipboardEvent) => {
    const item = Array.from(event.clipboardData?.items ?? []).find((entry) =>
      entry.type.startsWith("image/"),
    );

    if (!item) {
      return;
    }

    const file = item.getAsFile();

    if (!file) {
      return;
    }

    event.preventDefault();
    void processBlob(file);
  });

  useEffect(() => {
    window.addEventListener("paste", handleClipboardPaste);

    return () => {
      window.removeEventListener("paste", handleClipboardPaste);
    };
  }, []);

  const restoredDataset = restoredMetadata
    ? getDatasetById(restoredMetadata.datasetId)
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Restore From Screenshot</CardTitle>
        <CardDescription>
          Upload a screenshot, decode the embedded snapshot ID, and compare the
          recreated chart with the metadata resolved from storage. For reliable
          results, use a native screenshot from the same local app session and
          avoid resized or recompressed images.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={scanMode === "border-first" ? "default" : "outline"}
            onClick={() => {
              if (lastBlobRef.current) {
                void processBlob(lastBlobRef.current, "border-first");
                return;
              }

              setScanMode("border-first");
            }}
          >
            Border first
          </Button>
          <Button
            type="button"
            variant={scanMode === "full-image" ? "default" : "outline"}
            onClick={() => {
              if (lastBlobRef.current) {
                void processBlob(lastBlobRef.current, "full-image");
                return;
              }

              setScanMode("full-image");
            }}
          >
            Full image
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-4" />
            Upload screenshot
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (!file) {
                return;
              }

              void processBlob(file);
              event.target.value = "";
            }}
          />
        </div>

        <div
          className={`flex min-h-52 items-center justify-center rounded-2xl border border-dashed p-6 transition-colors ${
            isDragging
              ? "border-foreground bg-muted/40"
              : "border-border/80 bg-muted/20"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            const file = Array.from(event.dataTransfer.files).find((item) =>
              item.type.startsWith("image/"),
            );

            if (file) {
              void processBlob(file);
            }
          }}
        >
          <div className="max-w-sm text-center">
            {isScanning ? (
              <LoaderCircle className="mx-auto mb-4 size-8 animate-spin text-muted-foreground" />
            ) : (
              <ImageUp className="mx-auto mb-4 size-8 text-muted-foreground" />
            )}
            <p className="text-sm font-medium">
              Paste, drag, or upload a chart screenshot
            </p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              The scanner looks for the 34-pixel sentinel pattern, decodes the
              8-byte ID, and resolves the full metadata through the local batch
              snapshot API.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <ScanSearch className="size-4" />
              Restore status
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{scanMode}</Badge>
              <Badge>{lookupStatus}</Badge>
              {diagnostics ? <Badge>{diagnostics.matches} match(es)</Badge> : null}
              {diagnostics?.uniqueMatchIds.length ? (
                <Badge>{diagnostics.uniqueMatchIds.length} unique ID(s)</Badge>
              ) : null}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {error ??
                ambiguityWarning ??
                "The restore tool retries one lookup miss after five seconds to mirror the optimistic storage path."}
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <TimerReset className="size-4" />
              Decoded ID
            </div>
            <p className="font-mono text-sm">{decoded?.idText ?? "pending"}</p>
            <p className="mt-3 font-mono text-xs leading-6 text-muted-foreground">
              {formatBytes(decoded?.idBytes ?? null)}
            </p>
          </div>
        </div>

        {restoredDataset && restoredMetadata ? (
          <>
            <div className="rounded-2xl border border-border/70 bg-background p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <div className="text-sm font-medium">Resolved snapshot</div>
                <Badge>{decoded?.idText ?? "pending"}</Badge>
                <Badge>{restoredMetadata.datasetId}</Badge>
                <Badge>{restoredMetadata.chart.type}</Badge>
                <Badge>{restoredMetadata.frame.theme}</Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Snapshot ID
                  </div>
                  <div className="mt-2 font-mono text-sm">
                    {decoded?.idText ?? "pending"}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Dataset
                  </div>
                  <div className="mt-2 text-sm font-medium">
                    {restoredDataset.label}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Renderer
                  </div>
                  <div className="mt-2 text-sm font-medium">
                    {restoredMetadata.chart.type}
                    {restoredMetadata.chart.stacked ? ", stacked" : ""}
                    {restoredMetadata.chart.curve
                      ? `, ${restoredMetadata.chart.curve}`
                      : ""}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Generated
                  </div>
                  <div className="mt-2 font-mono text-sm">
                    {restoredMetadata.generatedAt}
                  </div>
                </div>
              </div>
              {diagnostics?.matchedScale && diagnostics.matchedScale !== 1 ? (
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  The uploaded image appears to have been rescaled. Restore
                  succeeded after scanning at scale{" "}
                  {diagnostics.matchedScale.toFixed(2)}.
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {previewUrl ? (
                <div className="rounded-2xl border border-border/70 bg-background p-4">
                  <div className="mb-3 text-sm font-medium">Input screenshot</div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded screenshot preview"
                    className="max-h-[24rem] w-full rounded-xl border border-border/70 object-contain"
                  />
                </div>
              ) : null}

              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <div className="text-sm font-medium">Recreated chart</div>
                  <Badge>{decoded?.idText ?? "pending"}</Badge>
                  <Badge>{restoredMetadata.chart.type}</Badge>
                </div>
                <ChartRenderer
                  dataset={restoredDataset}
                  metadata={restoredMetadata}
                />
              </div>
            </div>

            <MetadataPanel
              dataset={restoredDataset}
              metadata={restoredMetadata}
              title="Restored Metadata"
              description="This payload was resolved from the decoded snapshot ID and is the easiest source of truth to compare against the recreated chart."
            />
          </>
        ) : previewUrl ? (
          <div className="rounded-2xl border border-border/70 bg-background p-4">
            <div className="mb-3 text-sm font-medium">Input screenshot</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Uploaded screenshot preview"
              className="max-h-[24rem] w-full rounded-xl border border-border/70 object-contain"
            />
          </div>
        ) : null}

        {diagnostics ? (
          <div className="rounded-2xl border border-border/70 bg-background p-4">
            <div className="mb-3 text-sm font-medium">Scan diagnostics</div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                {diagnostics.rowsScanned} rows
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                {diagnostics.candidatesChecked} candidates
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                {diagnostics.sentinelCandidates} sentinels
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                {diagnostics.matches} matches
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                {diagnostics.uniqueMatchIds.length} unique IDs
              </div>
            </div>
            {diagnostics.topMatches.length > 0 ? (
              <div className="mt-3 space-y-2">
                <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Best candidate IDs
                </div>
                {diagnostics.topMatches.map((entry) => (
                  <div
                    key={`${entry.idText}-${entry.row}-${entry.startX}`}
                    className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-xs text-muted-foreground"
                  >
                    {entry.idText} row={entry.row} x={entry.startX} conf=
                    {entry.confidence.toFixed(3)} scale=
                    {entry.imageScale.toFixed(2)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {comparison.length > 0 ? (
          <div className="rounded-2xl border border-border/70 bg-background p-4">
            <div className="mb-3 text-sm font-medium">Mode comparison</div>
            <div className="grid gap-3 md:grid-cols-2">
              {comparison.map((entry) => (
                <div
                  key={entry.mode}
                  className="rounded-xl border border-border/60 bg-muted/20 p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge
                      className={
                        entry.mode === scanMode ? undefined : "bg-background"
                      }
                    >
                      {entry.mode}
                    </Badge>
                    <Badge className="bg-background">
                      {entry.durationMs.toFixed(2)} ms
                    </Badge>
                  </div>
                  <div className="space-y-1 font-mono text-xs text-muted-foreground">
                    <div>
                      {entry.diagnostics.rowsScanned} rows,{" "}
                      {entry.diagnostics.candidatesChecked} candidates
                    </div>
                    <div>
                      {entry.idText
                        ? `${entry.idText} @ row ${entry.row}, x=${entry.startX}, confidence ${entry.confidence?.toFixed(3)}, scale ${entry.diagnostics.matchedScale?.toFixed(2) ?? "1.00"}`
                        : "No match"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {decoded ? (
          <div className="rounded-2xl border border-border/70 bg-background p-4">
            <div className="mb-3 text-sm font-medium">Decode internals</div>
            <pre className="max-h-64 overflow-auto rounded-xl border border-border/70 bg-[#fafafa] p-4 font-mono text-[11px] leading-5 dark:bg-[#0f0f10]">
              <code>
                {decoded.steps
                  .map(
                    (step) =>
                      `${step.role.padEnd(8)} x=${String(step.x).padStart(4, " ")} dr=${String(step.deltaR).padStart(3, " ")} dg=${String(step.deltaG).padStart(3, " ")} db=${String(step.deltaB).padStart(3, " ")} ${step.bits ?? "--"} ${step.accepted ? "ok" : "reject"}`,
                  )
                  .join("\n")}
              </code>
            </pre>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
