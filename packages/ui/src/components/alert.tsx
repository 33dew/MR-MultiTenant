import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { CheckIcon, ErrorIcon, InfoIcon, WarningIcon } from "./icons";

export type AlertTone = "success" | "danger" | "warning" | "info";

const tones: Record<AlertTone, { color: string; Icon: typeof InfoIcon }> = {
  success: { color: "text-ok", Icon: CheckIcon },
  danger: { color: "text-err", Icon: ErrorIcon },
  warning: { color: "text-warn", Icon: WarningIcon },
  info: { color: "text-info", Icon: InfoIcon },
};

export interface AlertProps extends Omit<ComponentProps<"div">, "title"> {
  tone?: AlertTone;
  title?: ReactNode;
  action?: ReactNode;
}

export function Alert({
  tone = "info",
  title,
  action,
  className,
  role,
  children,
  ...props
}: AlertProps) {
  const { color, Icon } = tones[tone];

  return (
    <div
      role={role ?? (tone === "danger" || tone === "warning" ? "alert" : "status")}
      className={cx(
        "grid grid-cols-[20px_1fr] items-start gap-3 rounded-sm border border-[color-mix(in_oklch,currentColor_35%,transparent)] bg-[color-mix(in_oklch,currentColor_7%,var(--surface))] px-4 py-3.5 text-sm",
        action !== undefined && "sm:grid-cols-[20px_1fr_auto]",
        color,
        className,
      )}
      {...props}
    >
      <Icon size={20} className="mt-px" />
      <div className="flex min-w-0 flex-col gap-0.5 text-ink">
        {title !== undefined && <strong className="font-[650]">{title}</strong>}
        {children !== undefined && children !== null && (
          <div className={title === undefined ? undefined : "text-ink-2"}>{children}</div>
        )}
      </div>
      {action !== undefined && (
        <div className="col-start-2 text-ink sm:col-start-auto">{action}</div>
      )}
    </div>
  );
}
