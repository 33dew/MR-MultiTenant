import type { ComponentProps } from "react";

import { cx } from "../cx";

export type AlertTone = "success" | "danger" | "warning" | "info";

const tones: Record<AlertTone, string> = {
  success: "bg-success-soft text-success ring-success/25",
  danger: "bg-danger-soft text-danger ring-danger/25",
  warning: "bg-warning-soft text-warning ring-warning/25",
  info: "bg-info-soft text-info ring-info/25",
};

export interface AlertProps extends ComponentProps<"div"> {
  tone?: AlertTone;
}

export function Alert({ tone = "info", className, role, ...props }: AlertProps) {
  return (
    <div
      role={role ?? (tone === "danger" ? "alert" : "status")}
      className={cx("rounded-md px-4 py-3 text-body-sm ring-1 ring-inset", tones[tone], className)}
      {...props}
    />
  );
}
