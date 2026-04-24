"use client";

import { useEffect, useState } from "react";

import type { ChartMetadata, ChartTheme } from "@/lib/chart-schema/types";
import type { RgbColor } from "@/lib/stego/types";
import { stegoWorkerClient } from "@/lib/stego/client/worker-client";
import { STEGO_TOTAL_PIXELS } from "@/lib/stego/types";
import type { WorkerQueueStatus } from "@/workers/messages";

const watermarkBaseColors: Record<ChartTheme, RgbColor> = {
  light: { r: 229, g: 232, b: 236 },
  dark: { r: 60, g: 64, b: 71 },
};

export type StegoSnapshotState = {
  snapshotId: string | null;
  snapshotBytes: Uint8Array | null;
  binary: string | null;
  dataUrl: string | null;
  baseColor: RgbColor | null;
  queuedAt: string | null;
  queueStatus: WorkerQueueStatus | null;
  dpr: number;
  cssWidth: number;
  cssHeight: number;
  status: "idle" | "queueing" | "ready" | "error";
  error: string | null;
};

export function getWatermarkBaseColor(theme: ChartTheme) {
  return watermarkBaseColors[theme];
}

export function useStegoSnapshot(input: {
  scope: string;
  metadata: ChartMetadata;
  enabled: boolean;
  baseColor: RgbColor;
}) {
  const metadataKey = JSON.stringify(input.metadata);
  const [state, setState] = useState<StegoSnapshotState>({
    snapshotId: null,
    snapshotBytes: null,
    binary: null,
    dataUrl: null,
    baseColor: null,
    queuedAt: null,
    queueStatus: null,
    dpr: 1,
    cssWidth: STEGO_TOTAL_PIXELS,
    cssHeight: 1,
    status: "queueing",
    error: null,
  });

  useEffect(() => {
    const updateDpr = () => {
      const dpr = window.devicePixelRatio || 1;

      setState((current) => ({
        ...current,
        dpr,
        cssWidth: STEGO_TOTAL_PIXELS / dpr,
        cssHeight: 1 / dpr,
      }));
    };

    updateDpr();
    window.addEventListener("resize", updateDpr);

    return () => {
      window.removeEventListener("resize", updateDpr);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = stegoWorkerClient.subscribe((queueStatus) => {
      setState((current) => ({
        ...current,
        queueStatus,
      }));
    });

    void stegoWorkerClient.getQueueStatus().then((queueStatus) => {
      setState((current) => ({
        ...current,
        queueStatus,
      }));
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!input.enabled) {
      return;
    }

    let cancelled = false;
    const metadata = JSON.parse(metadataKey) as ChartMetadata;

    void stegoWorkerClient
      .queueSnapshot({
        scope: input.scope,
        metadata,
        baseColor: input.baseColor,
      })
      .then((result) => {
        if (cancelled) {
          return;
        }

        setState((current) => ({
          ...current,
          snapshotId: result.idText,
          snapshotBytes: result.idBytes,
          binary: result.binary,
          dataUrl: result.dataUrl,
          baseColor: result.baseColor,
          queuedAt: result.queuedAt,
          status: "ready",
          error: null,
        }));
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }

        setState((current) => ({
          ...current,
          status: "error",
          error: error instanceof Error ? error.message : "Unable to queue snapshot.",
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [input.baseColor, input.enabled, metadataKey, input.scope]);

  const status: StegoSnapshotState["status"] = !input.enabled
    ? "idle"
    : state.error
      ? "error"
      : state.dataUrl
        ? "ready"
        : "queueing";

  return {
    ...state,
    status,
  };
}
