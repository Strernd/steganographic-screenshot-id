import type {
  ChartSeries,
  CurveMode,
  DatasetDefinition,
  DemoConfig,
} from "@/lib/chart-schema/types";

export function getVisibleSeries(
  dataset: DatasetDefinition,
  requestedKeys: string[],
): ChartSeries[] {
  const visible = dataset.series.filter((series) =>
    requestedKeys.includes(series.key),
  );

  return visible.length > 0 ? visible : [dataset.series[0]];
}

export function normalizeCurve(
  chartType: DemoConfig["chartType"],
  allowCurve: boolean,
  curve: CurveMode,
) {
  if (!allowCurve || chartType === "bar") {
    return "linear" as const;
  }

  return curve;
}

export function normalizeConfig(
  dataset: DatasetDefinition,
  config: DemoConfig,
): DemoConfig {
  const visibleSeries = getVisibleSeries(dataset, config.visibleSeries).map(
    (series) => series.key,
  );
  const chartType = config.chartType;

  return {
    ...config,
    chartType,
    visibleSeries,
    curve: normalizeCurve(chartType, dataset.allowCurve, config.curve),
    stacked:
      chartType === "bar" && dataset.supportsStacked ? config.stacked : false,
  };
}
