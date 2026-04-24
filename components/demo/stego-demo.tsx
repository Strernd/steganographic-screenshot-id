"use client";

import { useState } from "react";
import { Activity, Camera, DatabaseZap, ScanSearch } from "lucide-react";

import { ChartConfigurator } from "@/components/demo/chart-configurator";
import { ChartPreview } from "@/components/demo/chart-preview";
import { DebugPanel } from "@/components/demo/debug-panel";
import { MetadataPanel } from "@/components/demo/metadata-panel";
import type { RestoreDebugState } from "@/components/demo/restore-debug";
import { ScreenshotRestore } from "@/components/demo/screenshot-restore";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDatasetById } from "@/data";
import { buildChartMetadata } from "@/lib/chart-schema/build-metadata";
import { createDefaultDemoConfig } from "@/lib/chart-schema/defaults";
import type { DemoConfig, DatasetId } from "@/lib/chart-schema/types";
import { useIntersectionVisible } from "@/lib/stego/client/intersection";
import {
  getWatermarkBaseColor,
  useStegoSnapshot,
} from "@/lib/stego/client/use-stego-snapshot";
import { STEGO_DEMO_SCOPE } from "@/workers/messages";

function nowStamp() {
  return new Date().toISOString();
}

const initialGeneratedAt = "2026-04-24T00:00:00.000Z";

export function StegoDemo() {
  const [config, setConfig] = useState<DemoConfig>(() =>
    createDefaultDemoConfig("web_traffic_30d"),
  );
  const [generatedAt, setGeneratedAt] = useState(initialGeneratedAt);
  const [activeTab, setActiveTab] = useState("encode");
  const [restoreDebug, setRestoreDebug] = useState<RestoreDebugState | null>(
    null,
  );
  const { setNode, isVisible } = useIntersectionVisible({
    rootMargin: "160px 0px 160px 0px",
    threshold: 0.2,
  });

  const dataset = getDatasetById(config.datasetId);
  const metadata = buildChartMetadata(dataset, config, generatedAt);
  const stego = useStegoSnapshot({
    scope: STEGO_DEMO_SCOPE,
    metadata,
    enabled: isVisible,
    baseColor: getWatermarkBaseColor(config.theme),
  });

  function updateConfig(patch: Partial<DemoConfig>) {
    setConfig((current) => ({
      ...current,
      ...patch,
    }));
    setGeneratedAt(nowStamp());
  }

  function handleDatasetChange(datasetId: DatasetId) {
    const nextConfig = createDefaultDemoConfig(datasetId);

    setConfig((current) => ({
      ...nextConfig,
      theme: current.theme,
    }));
    setGeneratedAt(nowStamp());
  }

  return (
    <div className={config.theme === "dark" ? "dark" : undefined}>
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(0,0,0,0.045),transparent_32%),linear-gradient(180deg,#ffffff_0%,#f6f6f7_100%)] px-4 py-8 text-foreground dark:bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_28%),linear-gradient(180deg,#111111_0%,#070707_100%)] sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
          <section className="rounded-[2rem] border border-border/70 bg-background/88 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur dark:bg-background/80 md:p-8">
            <div className="flex flex-col gap-6">
              <div className="max-w-3xl space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge>Steganographic chart demo</Badge>
                  <Badge>Live worker queue</Badge>
                  <Badge>Screenshot restore enabled</Badge>
                </div>
                <div className="space-y-3">
                  <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
                    Encode a compact snapshot ID into the chart border, then
                    recover the full chart from a screenshot.
                  </h1>
                  <p className="max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
                    Follow the flow from left to right: configure a chart,
                    capture a screenshot, and then restore the stored metadata
                    and recreated chart in a separate tab. The demo is based on{" "}
                    <a
                      href="https://www.datadoghq.com/blog/engineering/steganography-at-scale/"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground/80"
                    >
                      Datadog&apos;s steganography-at-scale write-up
                    </a>
                    .
                  </p>
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                      <Activity className="size-4" />
                      1. Configure
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">
                      Choose dataset, chart type, theme, and visible series.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                      <Camera className="size-4" />
                      2. Capture
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">
                      Take a screenshot of the encoded preview once the snapshot
                      ID is ready.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                      <ScanSearch className="size-4" />
                      3. Restore
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">
                      Decode the ID, resolve the stored payload, and compare the
                      recreated chart to the screenshot.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                    <DatabaseZap className="size-4" />
                    Current snapshot
                  </div>
                  <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                    <p>{dataset.label}</p>
                    <p>
                      {metadata.chart.yKeys.length} active keys,{" "}
                      {metadata.chart.type} renderer, {metadata.frame.theme} mode
                    </p>
                    <p className="font-mono text-xs">
                      {stego.snapshotId ?? "Queueing snapshot ID"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold tracking-tight">
                  Workflow
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  The main path stays in two steps now: encode first, then move
                  to restore once you have a screenshot.
                </p>
              </div>
              <TabsList className="grid h-auto w-full max-w-2xl grid-cols-3">
                <TabsTrigger value="encode">1. Encode</TabsTrigger>
                <TabsTrigger value="restore">2. Restore</TabsTrigger>
                <TabsTrigger value="inspect">Inspect</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="encode" className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
                <ChartConfigurator
                  dataset={dataset}
                  config={config}
                  onDatasetChange={handleDatasetChange}
                  onConfigChange={updateConfig}
                />
                <ChartPreview
                  containerRef={setNode}
                  dataset={dataset}
                  metadata={metadata}
                  stego={stego}
                />
              </div>
              <MetadataPanel dataset={dataset} metadata={metadata} />
            </TabsContent>

            <TabsContent value="restore">
              <ScreenshotRestore
                scope={STEGO_DEMO_SCOPE}
                onDebugChange={setRestoreDebug}
              />
            </TabsContent>

            <TabsContent value="inspect">
              <DebugPanel
                dataset={dataset}
                metadata={metadata}
                stego={stego}
                restore={restoreDebug}
              />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
