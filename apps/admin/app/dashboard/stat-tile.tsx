import type { ReactNode } from "react";

export interface StatTileProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}

export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 px-4.5 py-4">
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="text-[1.75rem] leading-[1.1] font-[650] tracking-[-0.02em] tabular-nums">
        {value}
      </dd>
      {detail !== undefined && <dd className="text-xs text-ink-3">{detail}</dd>}
    </div>
  );
}

export function StatStrip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="border border-line bg-surface">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] [&>div:not(:first-child)]:border-l [&>div]:border-line">
        {children}
      </dl>
    </section>
  );
}
