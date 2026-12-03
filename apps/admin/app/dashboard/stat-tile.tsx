import { Card } from "@multitenant/ui";
import type { ReactNode } from "react";

export interface StatTileProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}

export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <Card padding="md" className="flex flex-col gap-2">
      <p className="text-body-sm text-ink-mute">{label}</p>
      <p className="text-display-md font-semibold text-ink">{value}</p>
      {detail !== undefined && <p className="text-caption text-ink-mute">{detail}</p>}
    </Card>
  );
}
