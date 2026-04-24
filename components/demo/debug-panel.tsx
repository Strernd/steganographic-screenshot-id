"use client";

import {
  Binary,
  Boxes,
  Clock3,
  DatabaseZap,
  LoaderCircle,
  ScanSearch,
} from "lucide-react";
import { useState } from "react";

import type { RestoreDebugState } from "@/components/demo/restore-debug";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChartMetadata, DatasetDefinition } from "@/lib/chart-schema/types";
import type { StegoSnapshotState } from "@/lib/stego/client/use-stego-snapshot";

type DebugPanelProps = {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
  stego: StegoSnapshotState;
  restore: RestoreDebugState | null;
};

function formatBytes(value: number | null | undefined) {
  if (typeof value !== "number") {
    return "n/a";
  }

  if (value < 1024) {
    return `${value} B`;
  }

  return `${(value / 1024).toFixed(1)} KB`;
}

function formatByteSequence(bytes: Uint8Array | null) {
  if (!bytes) {
    return "n/a";
  }

  return Array.from(bytes, (value) => value.toString().padStart(3, " ")).join(
    " ",
  );
}

function formatRgb(
  color: StegoSnapshotState["baseColor"] | null | undefined,
) {
  if (!color) {
    return "n/a";
  }

  return `${color.r}, ${color.g}, ${color.b}`;
}

function formatChannelValue(value: number | null | undefined) {
  if (typeof value !== "number") {
    return "n/a";
  }

  return value.toString().padStart(3, " ");
}

export function DebugPanel({
  dataset,
  metadata,
  stego,
  restore,
}: DebugPanelProps) {
  const lastFlush = stego.queueStatus?.lastFlush;
  const [tab, setTab] = useState("encoding");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Debug Surface</CardTitle>
        <CardDescription>
          Worker telemetry, encoded ID state, queue internals, and decode
          comparisons stay visible here so the watermark path is inspectable
          without leaving the page.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Binary className="size-4" />
              Active keys
            </div>
            <div className="flex flex-wrap gap-2">
              {metadata.chart.yKeys.map((key) => (
                <Badge key={key}>{key}</Badge>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Boxes className="size-4" />
              Dataset cadence
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              {dataset.cadence} samples with a {metadata.chart.type} renderer and{" "}
              {metadata.frame.theme} frame.
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Clock3 className="size-4" />
              Snapshot ID
            </div>
            <p className="font-mono text-sm">{stego.snapshotId ?? "pending"}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {stego.binary
                ? `${stego.binary.slice(0, 16)}…`
                : stego.status === "queueing"
                  ? "Generating worker ID"
                  : "Waiting for visible chart"}
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <DatabaseZap className="size-4" />
              Queue depth
            </div>
            <p className="font-mono text-sm">
              {stego.queueStatus?.pendingCount ?? 0} pending
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {stego.queueStatus?.inflight
                ? "Flush in progress"
                : stego.queueStatus?.flushScheduled
                  ? "Flush timer armed"
                  : "Queue idle"}
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="encoding">Encoding</TabsTrigger>
            <TabsTrigger value="queue">Queue</TabsTrigger>
            <TabsTrigger value="decode">Decode</TabsTrigger>
          </TabsList>

          <TabsContent value="encoding">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Binary className="size-4" />
                  Encoded payload
                </div>
                <div className="space-y-3">
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Snapshot ID
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {stego.snapshotId ?? "pending"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Raw bytes
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {formatByteSequence(stego.snapshotBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Binary
                    </div>
                    <div className="mt-2 break-all font-mono text-xs leading-6">
                      {stego.binary ?? "pending"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <LoaderCircle className="size-4" />
                  Render contract
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Base color
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {formatRgb(stego.baseColor)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      BMP rail size
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {stego.cssWidth.toFixed(2)} x {stego.cssHeight.toFixed(2)} px
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Frame
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {metadata.frame.width}x{metadata.frame.height}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      DPR
                    </div>
                    <div className="mt-2 font-mono text-sm">
                      {stego.dpr.toFixed(2)}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {stego.error
                    ? stego.error
                    : stego.queuedAt
                      ? `Snapshot queued at ${stego.queuedAt}.`
                      : "The hook waits until the chart intersects before queueing work."}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="queue">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <ScanSearch className="size-4" />
                  Worker and flush state
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Flush policy
                    </div>
                    <div className="mt-2 space-y-1 font-mono text-sm">
                      <div>
                        {stego.queueStatus?.thresholds.flushDelayMs ?? 2500} ms delay
                      </div>
                      <div>
                        {stego.queueStatus?.thresholds.gzipBatchThreshold ?? 10} item
                        gzip threshold
                      </div>
                      <div>
                        {formatBytes(
                          stego.queueStatus?.thresholds.gzipSizeThresholdBytes,
                        )}{" "}
                        payload threshold
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Latest flush
                    </div>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="font-mono">
                        {lastFlush
                          ? `${lastFlush.batchSize} items in ${lastFlush.durationMs} ms`
                          : "No flush yet"}
                      </div>
                      <div className="text-muted-foreground">
                        {lastFlush?.ok
                          ? lastFlush.compressed
                            ? `gzip on, ${formatBytes(lastFlush.compressedBytes)} sent`
                            : `identity body, ${formatBytes(lastFlush.uncompressedBytes)} sent`
                          : lastFlush?.error ??
                            "The queue will flush after the next timer."}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <DatabaseZap className="size-4" />
                  Queue status
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge>{stego.queueStatus?.pendingCount ?? 0} pending</Badge>
                    <Badge>
                      {stego.queueStatus?.gzipSupported
                        ? "CompressionStream"
                        : "No gzip API"}
                    </Badge>
                    <Badge>
                      {stego.queueStatus?.inflight ? "Inflight" : "Idle"}
                    </Badge>
                  </div>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {stego.queueStatus?.flushScheduled
                      ? "A flush is scheduled and the worker is holding the batch until the delay elapses."
                      : "No flush timer is active right now."}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="decode">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <ScanSearch className="size-4" />
                  Decode state
                </div>
                {restore ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge>{restore.scanMode}</Badge>
                      <Badge>{restore.lookupStatus}</Badge>
                      {restore.restoredDatasetId ? (
                        <Badge className="bg-background">
                          {restore.restoredDatasetId}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                        {restore.inputSize
                          ? `${restore.inputSize.width}x${restore.inputSize.height}`
                          : "n/a"}{" "}
                        image
                      </div>
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                        {restore.diagnostics?.rowsScanned ?? 0} rows
                      </div>
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                        {restore.diagnostics?.sentinelCandidates ?? 0} sentinels
                      </div>
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                        {restore.decoded?.confidence?.toFixed(3) ?? "n/a"} conf
                      </div>
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 font-mono text-sm">
                        {restore.diagnostics?.uniqueMatchIds.length ?? 0} unique IDs
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                      <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                        Active match
                      </div>
                      <div className="mt-2 font-mono text-sm">
                        {restore.decoded?.idText ?? "pending"}
                      </div>
                      <div className="mt-2 font-mono text-xs leading-6 text-muted-foreground">
                        row={restore.decoded?.row ?? "n/a"} startX=
                        {restore.decoded?.startX ?? "n/a"} base=
                        {restore.decoded
                          ? `${formatChannelValue(restore.decoded.baseColor.r)} ${formatChannelValue(restore.decoded.baseColor.g)} ${formatChannelValue(restore.decoded.baseColor.b)}`
                          : "n/a"} scale=
                        {restore.decoded?.imageScale?.toFixed(2) ?? "n/a"}
                      </div>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        {restore.error ??
                          restore.ambiguityWarning ??
                          "The restore tool compares border-first and full-image scans side by side so scan cost and match stability stay visible."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-muted-foreground">
                    Paste, drag, or upload a screenshot to populate decode telemetry.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Clock3 className="size-4" />
                  Mode comparison
                </div>
                {restore?.comparison.length ? (
                  <div className="space-y-3">
                    {restore.comparison.map((entry) => (
                      <div
                        key={entry.mode}
                        className="rounded-xl border border-border/60 bg-muted/20 p-3"
                      >
                        <div className="mb-2 flex flex-wrap gap-2">
                          <Badge
                            className={
                              entry.mode === restore.scanMode
                                ? undefined
                                : "bg-background"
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
                            {entry.diagnostics.rowsScanned} rows /{" "}
                            {entry.diagnostics.candidatesChecked} candidates /{" "}
                            {entry.diagnostics.matches} matches /{" "}
                            {entry.diagnostics.uniqueMatchIds.length} unique IDs
                          </div>
                          <div>
                            {entry.idText
                              ? `${entry.idText} row=${entry.row} x=${entry.startX} conf=${entry.confidence?.toFixed(3)} scale=${entry.diagnostics.matchedScale?.toFixed(2) ?? "1.00"}`
                              : "No match"}
                          </div>
                          {entry.diagnostics.topMatches.length > 1 ? (
                            <div>
                              top IDs:{" "}
                              {entry.diagnostics.topMatches
                                .map((match) => `${match.idText}:${match.confidence.toFixed(3)}@${match.imageScale.toFixed(2)}`)
                                .join(", ")}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-muted-foreground">
                    Comparison results appear after the first screenshot scan.
                  </p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
