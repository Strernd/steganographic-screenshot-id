export const datasetIds = [
  "web_traffic_30d",
  "revenue_by_region_12m",
  "latency_percentiles_24h",
  "cpu_memory_7d",
] as const;

export const chartTypes = ["line", "area", "bar"] as const;
export const chartThemes = ["light", "dark"] as const;
export const curveModes = ["linear", "monotone"] as const;

export type DatasetId = (typeof datasetIds)[number];
export type ChartType = (typeof chartTypes)[number];
export type ChartTheme = (typeof chartThemes)[number];
export type CurveMode = (typeof curveModes)[number];
export type ChartPointValue = string | number;
export type ChartPoint = Record<string, ChartPointValue>;

export type ChartSeries = {
  key: string;
  label: string;
  color: string;
};

export type DatasetDefinition = {
  id: DatasetId;
  label: string;
  title: string;
  description: string;
  cadence: string;
  xKey: string;
  xLabel: string;
  yLabel: string;
  recommendedChart: ChartType;
  allowCurve: boolean;
  supportsStacked: boolean;
  points: ChartPoint[];
  series: ChartSeries[];
};

export type DemoConfig = {
  datasetId: DatasetId;
  title: string;
  chartType: ChartType;
  visibleSeries: string[];
  theme: ChartTheme;
  stacked: boolean;
  curve: CurveMode;
};

export type ChartMetadata = {
  version: 1;
  datasetId: DatasetId;
  title: string;
  description?: string;
  chart: {
    type: ChartType;
    stacked?: boolean;
    curve?: CurveMode;
    xKey: string;
    yKeys: string[];
  };
  series: ChartSeries[];
  axes: {
    xLabel?: string;
    yLabel?: string;
  };
  frame: {
    theme: ChartTheme;
    width: number;
    height: number;
  };
  generatedAt: string;
};

export type ChartRenderPoint = {
  index: number;
  label: string;
  values: Record<string, number>;
};

export type ChartRenderModel = {
  xKey: string;
  points: ChartRenderPoint[];
  series: ChartSeries[];
  yMax: number;
  totals: number[];
};
