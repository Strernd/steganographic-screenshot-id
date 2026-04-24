import { CopyCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChartMetadata, DatasetDefinition } from "@/lib/chart-schema/types";

type MetadataPanelProps = {
  dataset: DatasetDefinition;
  metadata: ChartMetadata;
  title?: string;
  description?: string;
};

export function MetadataPanel({
  dataset,
  metadata,
  title = "Metadata",
  description = "The full chart document is already shaped to match the snapshot store contract from later batches.",
}: MetadataPanelProps) {
  const json = JSON.stringify(metadata, null, 2);

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <CopyCheck className="size-4 text-muted-foreground" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>{dataset.id}</Badge>
          <Badge>{metadata.series.length} series</Badge>
          <Badge>{dataset.points.length} points</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              X axis
            </div>
            <div className="mt-2 text-sm font-medium">{metadata.axes.xLabel}</div>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Y axis
            </div>
            <div className="mt-2 text-sm font-medium">{metadata.axes.yLabel}</div>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Generated
            </div>
            <div className="mt-2 font-mono text-sm">{metadata.generatedAt}</div>
          </div>
        </div>
        <pre className="max-h-[30rem] overflow-auto rounded-2xl border border-border/70 bg-[#fafafa] p-4 font-mono text-[12px] leading-6 text-foreground dark:bg-[#0f0f10]">
          <code>{json}</code>
        </pre>
      </CardContent>
    </Card>
  );
}
