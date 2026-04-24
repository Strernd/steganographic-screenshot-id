import type { CSSProperties } from "react";

import type { ChartMetadata, DatasetDefinition } from "@/lib/chart-schema/types";
import { buildChartRenderModel } from "@/lib/chart-schema/render-model";
import type { StegoSnapshotState } from "@/lib/stego/client/use-stego-snapshot";

type ChartRendererProps = {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
  stego?: StegoSnapshotState;
};

const width = 920;
const height = 360;
const margins = { top: 24, right: 24, bottom: 52, left: 56 };

function getChartBounds() {
  return {
    innerWidth: width - margins.left - margins.right,
    innerHeight: height - margins.top - margins.bottom,
    bottom: height - margins.bottom,
  };
}

function toY(value: number, maxValue: number) {
  const { innerHeight, bottom } = getChartBounds();
  return bottom - (value / maxValue) * innerHeight;
}

function buildLinearPath(points: Array<{ x: number; y: number }>) {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

function buildSmoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 3) {
    return buildLinearPath(points);
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midpointX = (current.x + next.x) / 2;
    const midpointY = (current.y + next.y) / 2;
    path += ` Q ${current.x} ${current.y} ${midpointX} ${midpointY}`;
  }

  const penultimate = points[points.length - 2];
  const last = points[points.length - 1];

  path += ` Q ${penultimate.x} ${penultimate.y} ${last.x} ${last.y}`;

  return path;
}

function buildAreaPath(
  points: Array<{ x: number; y: number }>,
  maxValue: number,
  smooth: boolean,
) {
  const bottom = toY(0, maxValue);
  const line = smooth ? buildSmoothPath(points) : buildLinearPath(points);
  const first = points[0];
  const last = points[points.length - 1];

  return `${line} L ${last.x} ${bottom} L ${first.x} ${bottom} Z`;
}

function ChartGrid({ yMax }: { yMax: number }) {
  const { innerWidth } = getChartBounds();
  const ticks = 5;

  return (
    <g>
      {Array.from({ length: ticks + 1 }, (_, index) => {
        const value = Math.round((yMax / ticks) * index);
        const y = toY(value, yMax);

        return (
          <g key={value}>
            <line
              x1={margins.left}
              x2={margins.left + innerWidth}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeDasharray="4 8"
              className="text-border/80"
            />
            <text
              x={margins.left - 10}
              y={y + 4}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[11px]"
            >
              {value}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function ChartAxes({
  labels,
  yMax,
}: {
  labels: string[];
  yMax: number;
}) {
  const { innerWidth, bottom } = getChartBounds();
  const step = labels.length > 1 ? innerWidth / (labels.length - 1) : innerWidth;
  const interval = Math.max(1, Math.ceil(labels.length / 6));

  return (
    <>
      <ChartGrid yMax={yMax} />
      <line
        x1={margins.left}
        x2={margins.left + innerWidth}
        y1={bottom}
        y2={bottom}
        stroke="currentColor"
        className="text-border"
      />
      {labels.map((label, index) => {
        if (index % interval !== 0 && index !== labels.length - 1) {
          return null;
        }

        const x = margins.left + step * index;

        return (
          <text
            key={`${label}-${index}`}
            x={x}
            y={height - 20}
            textAnchor="middle"
            className="fill-muted-foreground font-mono text-[11px]"
          >
            {label}
          </text>
        );
      })}
    </>
  );
}

function AreaOrLineChart({
  dataset,
  metadata,
}: {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
}) {
  const model = buildChartRenderModel(dataset, metadata);
  const { innerWidth } = getChartBounds();
  const step = model.points.length > 1 ? innerWidth / (model.points.length - 1) : 0;
  const smooth = metadata.chart.curve === "monotone";
  const paddedMax = model.yMax * 1.1;

  return (
    <>
      <ChartAxes
        labels={model.points.map((point) => point.label)}
        yMax={paddedMax}
      />
      {model.series.map((series) => {
        const points = model.points.map((point) => ({
          x: margins.left + step * point.index,
          y: toY(point.values[series.key], paddedMax),
        }));
        const linePath = smooth ? buildSmoothPath(points) : buildLinearPath(points);

        return (
          <g key={series.key}>
            {metadata.chart.type === "area" ? (
              <path
                d={buildAreaPath(points, paddedMax, smooth)}
                fill={series.color}
                fillOpacity="0.12"
              />
            ) : null}
            <path
              d={linePath}
              fill="none"
              stroke={series.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((point) => (
              <circle
                key={`${series.key}-${point.x}`}
                cx={point.x}
                cy={point.y}
                r="3"
                fill={series.color}
                stroke="var(--color-card)"
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      })}
    </>
  );
}

function BarChart({
  dataset,
  metadata,
}: {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
}) {
  const model = buildChartRenderModel(dataset, metadata);
  const { innerWidth, innerHeight } = getChartBounds();
  const groupWidth = innerWidth / model.points.length;
  const barPadding = 12;
  const stacked = Boolean(metadata.chart.stacked);
  const barWidth = stacked
    ? Math.max(18, groupWidth - barPadding)
    : Math.max(10, (groupWidth - barPadding) / Math.max(model.series.length, 1));
  const paddedMax = model.yMax * 1.12;

  return (
    <>
      <ChartAxes
        labels={model.points.map((point) => point.label)}
        yMax={paddedMax}
      />
      {model.points.map((point, pointIndex) => {
        const groupX = margins.left + groupWidth * pointIndex + barPadding / 2;
        let stackedOffset = 0;

        return (
          <g key={point.label}>
            {model.series.map((series, seriesIndex) => {
              const value = point.values[series.key];
              const segmentHeight = (value / paddedMax) * innerHeight;
              const x = stacked ? groupX : groupX + barWidth * seriesIndex;
              const y = stacked
                ? toY(stackedOffset + value, paddedMax)
                : toY(value, paddedMax);

              if (stacked) {
                stackedOffset += value;
              }

              return (
                <rect
                  key={series.key}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(segmentHeight, 0)}
                  rx="8"
                  fill={series.color}
                  fillOpacity={stacked ? 0.9 : 0.78}
                />
              );
            })}
          </g>
        );
      })}
    </>
  );
}

function Legend({ metadata }: { metadata: ChartMetadata }) {
  return (
    <div className="flex flex-wrap gap-3 border-b border-border/70 pb-4">
      {metadata.series.map((series) => (
        <div
          key={series.key}
          className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-1.5 text-xs text-muted-foreground"
        >
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: series.color }}
          />
          <span className="font-medium text-foreground">{series.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ChartRenderer({ dataset, metadata, stego }: ChartRendererProps) {
  const borderStyle = {
    "--watermark-base-color":
      metadata.frame.theme === "dark"
        ? "rgb(var(--watermark-base-color-dark))"
        : "rgb(var(--watermark-base-color-light))",
  } as CSSProperties;

  return (
    <div className="space-y-5">
      <Legend metadata={metadata} />
      <div
        className="relative overflow-hidden rounded-2xl p-px"
        style={{
          ...borderStyle,
          backgroundColor: "var(--watermark-base-color)",
        }}
      >
        {stego?.dataUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stego.dataUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-0 z-20 max-w-none image-rendering-pixelated"
              style={{
                width: `${stego.cssWidth}px`,
                height: `${stego.cssHeight}px`,
              }}
            />
          </>
        ) : null}
        <div className="rounded-[calc(theme(borderRadius.2xl)-1px)] bg-[linear-gradient(180deg,rgba(255,255,255,0.82),rgba(246,246,247,0.98))] p-4 dark:bg-[linear-gradient(180deg,rgba(22,22,23,0.94),rgba(12,12,13,1))]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="relative z-10 w-full"
            role="img"
            aria-label={`${metadata.title} chart`}
          >
            {metadata.chart.type === "bar" ? (
              <BarChart dataset={dataset} metadata={metadata} />
            ) : (
              <AreaOrLineChart dataset={dataset} metadata={metadata} />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
