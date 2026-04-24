import type {
  ChartMetadata,
  ChartRenderModel,
  ChartRenderPoint,
  DatasetDefinition,
} from "@/lib/chart-schema/types";

function toNumericRecord(
  point: DatasetDefinition["points"][number],
  seriesKeys: string[],
) {
  const values: Record<string, number> = {};

  for (const key of seriesKeys) {
    const value = point[key];
    values[key] = typeof value === "number" ? value : 0;
  }

  return values;
}

export function buildChartRenderModel(
  dataset: DatasetDefinition,
  metadata: ChartMetadata,
): ChartRenderModel {
  const seriesKeys = metadata.chart.yKeys;
  const points: ChartRenderPoint[] = dataset.points.map((point, index) => ({
    index,
    label: String(point[dataset.xKey]),
    values: toNumericRecord(point, seriesKeys),
  }));
  const totals = points.map((point) =>
    seriesKeys.reduce((sum, key) => sum + point.values[key], 0),
  );
  const series = dataset.series.filter((item) => seriesKeys.includes(item.key));
  const rawMax =
    metadata.chart.type === "bar" && metadata.chart.stacked
      ? Math.max(...totals)
      : Math.max(...points.flatMap((point) => Object.values(point.values)));

  return {
    xKey: dataset.xKey,
    points,
    series,
    totals,
    yMax: Math.max(rawMax, 1),
  };
}
