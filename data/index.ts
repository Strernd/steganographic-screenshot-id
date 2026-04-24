import { cpuMemory7d } from "@/data/cpu-memory-7d";
import { latencyPercentiles24h } from "@/data/latency-percentiles-24h";
import { revenueByRegion12m } from "@/data/revenue-by-region-12m";
import { webTraffic30d } from "@/data/web-traffic-30d";
import type { DatasetDefinition, DatasetId } from "@/lib/chart-schema/types";

export const datasets = [
  {
    id: "web_traffic_30d",
    label: "Web traffic, 30 days",
    title: "Traffic acquisition trends",
    description: "Daily visits, signups, and conversions over the last 30 days.",
    cadence: "Daily",
    xKey: "day",
    xLabel: "Day",
    yLabel: "Count",
    recommendedChart: "line",
    allowCurve: true,
    supportsStacked: false,
    points: webTraffic30d,
    series: [
      { key: "visits", label: "Visits", color: "#111111" },
      { key: "signups", label: "Signups", color: "#4f46e5" },
      { key: "conversions", label: "Conversions", color: "#0f766e" },
    ],
  },
  {
    id: "revenue_by_region_12m",
    label: "Revenue by region, 12 months",
    title: "Regional revenue composition",
    description: "Monthly revenue split across North America, Europe, and APAC.",
    cadence: "Monthly",
    xKey: "month",
    xLabel: "Month",
    yLabel: "Revenue ($k)",
    recommendedChart: "bar",
    allowCurve: false,
    supportsStacked: true,
    points: revenueByRegion12m,
    series: [
      { key: "northAmerica", label: "North America", color: "#111111" },
      { key: "europe", label: "Europe", color: "#2563eb" },
      { key: "apac", label: "APAC", color: "#d97706" },
    ],
  },
  {
    id: "latency_percentiles_24h",
    label: "Latency percentiles, 24 hours",
    title: "Service latency profile",
    description: "Hourly p50, p95, and p99 latency for a representative service.",
    cadence: "Hourly",
    xKey: "hour",
    xLabel: "Hour",
    yLabel: "Latency (ms)",
    recommendedChart: "line",
    allowCurve: true,
    supportsStacked: false,
    points: latencyPercentiles24h,
    series: [
      { key: "p50", label: "p50", color: "#111111" },
      { key: "p95", label: "p95", color: "#7c3aed" },
      { key: "p99", label: "p99", color: "#dc2626" },
    ],
  },
  {
    id: "cpu_memory_7d",
    label: "CPU and memory, 7 days",
    title: "Runtime utilization envelope",
    description: "Half-day CPU and memory utilization over the last week.",
    cadence: "12 hour",
    xKey: "slot",
    xLabel: "Window",
    yLabel: "Utilization (%)",
    recommendedChart: "area",
    allowCurve: true,
    supportsStacked: false,
    points: cpuMemory7d,
    series: [
      { key: "cpu", label: "CPU", color: "#111111" },
      { key: "memory", label: "Memory", color: "#059669" },
    ],
  },
] satisfies DatasetDefinition[];

export const datasetMap = new Map<DatasetId, DatasetDefinition>(
  datasets.map((dataset) => [dataset.id, dataset]),
);

export function getDatasetById(datasetId: DatasetId) {
  const dataset = datasetMap.get(datasetId);

  if (!dataset) {
    throw new Error(`Unknown dataset: ${datasetId}`);
  }

  return dataset;
}
