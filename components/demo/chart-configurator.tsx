"use client";

import { ChartColumn, ChartNoAxesColumn, ChartSpline, MoonStar, SunMedium } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { datasets } from "@/data";
import type { DatasetDefinition, DemoConfig } from "@/lib/chart-schema/types";
import { cn } from "@/lib/utils";

type ChartConfiguratorProps = {
  dataset: DatasetDefinition;
  config: DemoConfig;
  onDatasetChange: (datasetId: DemoConfig["datasetId"]) => void;
  onConfigChange: (patch: Partial<DemoConfig>) => void;
};

const chartTypeOptions = [
  { value: "line", label: "Line", icon: ChartSpline },
  { value: "area", label: "Area", icon: ChartNoAxesColumn },
  { value: "bar", label: "Bar", icon: ChartColumn },
] as const;

export function ChartConfigurator({
  dataset,
  config,
  onDatasetChange,
  onConfigChange,
}: ChartConfiguratorProps) {
  const canCurve = dataset.allowCurve && config.chartType !== "bar";
  const canStack = dataset.supportsStacked && config.chartType === "bar";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configure</CardTitle>
        <CardDescription>
          Pick a deterministic dataset and tune the chart metadata that later
          batches will snapshot and encode.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Dataset preset
          </label>
          <select
            value={config.datasetId}
            onChange={(event) => onDatasetChange(event.target.value as DemoConfig["datasetId"])}
            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            {datasets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-sm leading-6 text-muted-foreground">
            {dataset.description}
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Title
          </label>
          <Input
            value={config.title}
            onChange={(event) => onConfigChange({ title: event.target.value })}
            placeholder="Chart title"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Chart type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {chartTypeOptions.map((option) => {
              const Icon = option.icon;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      chartType: option.value,
                      stacked:
                        option.value === "bar" && dataset.supportsStacked
                          ? config.stacked
                          : false,
                    })
                  }
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors",
                    config.chartType === option.value
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="size-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Visible series
          </label>
          <div className="space-y-2">
            {dataset.series.map((series) => {
              const isActive = config.visibleSeries.includes(series.key);
              const isOnlyActive =
                isActive && config.visibleSeries.length === 1;

              return (
                <label
                  key={series.key}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-background px-3 py-2.5"
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: series.color }}
                    />
                    <span className="text-sm font-medium">{series.label}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={isActive}
                    disabled={isOnlyActive}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...config.visibleSeries, series.key]
                        : config.visibleSeries.filter((key) => key !== series.key);

                      onConfigChange({ visibleSeries: next });
                    }}
                    className="size-4 rounded border-input accent-foreground"
                  />
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Theme
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={config.theme === "light" ? "default" : "outline"}
                onClick={() => onConfigChange({ theme: "light" })}
                className="justify-center"
              >
                <SunMedium className="size-4" />
                Light
              </Button>
              <Button
                type="button"
                variant={config.theme === "dark" ? "default" : "outline"}
                onClick={() => onConfigChange({ theme: "dark" })}
                className="justify-center"
              >
                <MoonStar className="size-4" />
                Dark
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Rendering mode
            </label>
            <div className="space-y-2">
              <button
                type="button"
                disabled={!canCurve}
                onClick={() =>
                  onConfigChange({
                    curve: config.curve === "monotone" ? "linear" : "monotone",
                  })
                }
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-colors",
                  canCurve
                    ? "border-border bg-background hover:bg-muted"
                    : "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground",
                )}
              >
                <span>Curve smoothing</span>
                <span className="font-mono text-xs uppercase tracking-[0.16em]">
                  {canCurve ? config.curve : "off"}
                </span>
              </button>
              <button
                type="button"
                disabled={!canStack}
                onClick={() => onConfigChange({ stacked: !config.stacked })}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-colors",
                  canStack
                    ? "border-border bg-background hover:bg-muted"
                    : "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground",
                )}
              >
                <span>Stacked bars</span>
                <span className="font-mono text-xs uppercase tracking-[0.16em]">
                  {canStack && config.stacked ? "on" : "off"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
