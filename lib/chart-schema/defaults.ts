import { getDatasetById } from "@/data";
import type { DatasetId, DemoConfig } from "@/lib/chart-schema/types";

export function createDefaultDemoConfig(datasetId: DatasetId): DemoConfig {
  const dataset = getDatasetById(datasetId);

  return {
    datasetId,
    title: dataset.title,
    chartType: dataset.recommendedChart,
    visibleSeries: dataset.series.map((series) => series.key),
    theme: "light",
    stacked: false,
    curve: dataset.allowCurve ? "monotone" : "linear",
  };
}
