import type { ComponentProps } from "react";

import { cx } from "../cx";

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cx("w-full border-collapse text-left text-[0.8125rem]", className)}
        {...props}
      />
    </div>
  );
}

export function TableHead(props: ComponentProps<"thead">) {
  return <thead {...props} />;
}

export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cx(
        "[tbody_&]:hover:bg-[color-mix(in_oklch,var(--ink)_3%,transparent)]",
        className,
      )}
      {...props}
    />
  );
}

export interface TableCellProps extends ComponentProps<"td"> {
  numeric?: boolean;
}

export function TableHeaderCell({
  numeric = false,
  className,
  scope = "col",
  ...props
}: ComponentProps<"th"> & { numeric?: boolean }) {
  return (
    <th
      scope={scope}
      className={cx(
        "h-8.5 border-b border-line px-3 text-xs font-semibold whitespace-nowrap text-ink-2",
        numeric && "text-right",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ numeric = false, className, ...props }: TableCellProps) {
  return (
    <td
      className={cx(
        "h-10 border-b border-line px-3 text-ink",
        numeric && "text-right tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
