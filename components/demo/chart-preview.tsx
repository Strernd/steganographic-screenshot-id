import { Eye, Palette } from "lucide-react";

import { ChartRenderer } from "@/components/charts/chart-renderer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChartMetadata, DatasetDefinition } from "@/lib/chart-schema/types";
import type { StegoSnapshotState } from "@/lib/stego/client/use-stego-snapshot";

type ChartPreviewProps = {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
  stego: StegoSnapshotState;
  containerRef?: (node: HTMLDivElement | null) => void;
};

export function ChartPreview({
  dataset,
  metadata,
  stego,
  containerRef,
}: ChartPreviewProps) {
  return (
    <div ref={containerRef}>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>{metadata.title}</CardTitle>
              <CardDescription>{dataset.description}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{metadata.chart.type}</Badge>
              <Badge>{metadata.frame.theme}</Badge>
              <Badge>{dataset.cadence}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <ChartRenderer dataset={dataset} metadata={metadata} stego={stego} />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Eye className="size-4" />
                Preview state
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                The chart now queues validated metadata, receives an 8-byte ID
                back from the worker, and paints the deterministic BMP
                watermark directly into the frame border.
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Palette className="size-4" />
                Frame contract
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                Theme, frame size, border placement, and DPR-scaled raster
                dimensions stay aligned so screenshot decoding does not depend
                on hardcoded theme rules.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
