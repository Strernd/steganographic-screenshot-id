import { getVisibleSeries, normalizeConfig } from "@/lib/chart-schema/schema";
import type {
  ChartMetadata,
  DatasetDefinition,
  DemoConfig,
} from "@/lib/chart-schema/types";

export function buildChartMetadata(
  dataset: DatasetDefinition,
  config: DemoConfig,
  generatedAt: string,
): ChartMetadata {
  const normalizedConfig = normalizeConfig(dataset, config);
  const visibleSeries = getVisibleSeries(dataset, normalizedConfig.visibleSeries);

  return {
    version: 1,
    datasetId: dataset.id,
    title: normalizedConfig.title.trim() || dataset.title,
    description: dataset.description,
    chart: {
      type: normalizedConfig.chartType,
      stacked:
        normalizedConfig.chartType === "bar" && normalizedConfig.stacked
          ? true
          : undefined,
      curve:
        normalizedConfig.chartType === "bar"
          ? undefined
          : normalizedConfig.curve,
      xKey: dataset.xKey,
      yKeys: visibleSeries.map((series) => series.key),
    },
    series: visibleSeries,
    axes: {
      xLabel: dataset.xLabel,
      yLabel: dataset.yLabel,
    },
    frame: {
      theme: normalizedConfig.theme,
      width: 960,
      height: 420,
    },
    generatedAt,
  };
}
