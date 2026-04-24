import { z } from "zod";

import {
  chartThemes,
  chartTypes,
  curveModes,
  datasetIds,
} from "@/lib/chart-schema/types";

const isoTimestampSchema = z
  .string()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Expected an ISO timestamp",
  });

export const chartSeriesSchema = z
  .object({
    key: z.string().min(1),
    label: z.string().min(1),
    color: z.string().min(1),
  })
  .strict();

export const chartMetadataSchema = z
  .object({
    version: z.literal(1),
    datasetId: z.enum(datasetIds),
    title: z.string().min(1),
    description: z.string().min(1).optional(),
    chart: z
      .object({
        type: z.enum(chartTypes),
        stacked: z.boolean().optional(),
        curve: z.enum(curveModes).optional(),
        xKey: z.string().min(1),
        yKeys: z.array(z.string().min(1)).min(1),
      })
      .strict(),
    series: z.array(chartSeriesSchema).min(1),
    axes: z
      .object({
        xLabel: z.string().min(1).optional(),
        yLabel: z.string().min(1).optional(),
      })
      .strict(),
    frame: z
      .object({
        theme: z.enum(chartThemes),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
      })
      .strict(),
    generatedAt: isoTimestampSchema,
  })
  .strict();
