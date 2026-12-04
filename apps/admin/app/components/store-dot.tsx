import { cx, Dot } from "@multitenant/ui";

import { storeAccent } from "~/lib/color";

export interface StoreDotProps {
  theme: { accent: string | null; preset?: string | null };
  className?: string;
}

export function StoreDot({ theme, className }: StoreDotProps) {
  return (
    <Dot
      color={storeAccent(theme)}
      className={cx("shadow-[inset_0_0_0_1px_rgb(0_0_0/0.2)]", className)}
    />
  );
}

export function StoreSwatch({ theme, className }: StoreDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-3.5 shrink-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.2)]",
        className,
      )}
      style={{ backgroundColor: storeAccent(theme) }}
    />
  );
}
