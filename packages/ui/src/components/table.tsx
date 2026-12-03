import type { ComponentProps } from "react";

import { cx } from "../cx";

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-hairline bg-surface">
      <table
        className={cx("w-full border-collapse text-left text-body-sm", className)}
        {...props}
      />
    </div>
  );
}

export function TableHead({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cx("bg-canvas-soft", className)} {...props} />;
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody className={cx("divide-y divide-hairline", className)} {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return <tr className={cx("transition-colors hover:bg-canvas-soft/60", className)} {...props} />;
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
        "border-b border-hairline px-4 py-2.5 text-caption font-medium text-ink-mute",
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
        "px-4 py-3 text-ink",
        numeric && "text-right tabular-nums tracking-tight",
        className,
      )}
      {...props}
    />
  );
}
