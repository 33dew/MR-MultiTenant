import {
  type DialogHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useRef,
} from "react";

import { cx } from "../cx";
import { dialogClassName } from "./card";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter(
    (element) => !element.closest("[inert]") && element.getClientRects().length > 0,
  );
}

export function trapFocus(event: KeyboardEvent<HTMLElement>, root: HTMLElement): void {
  if (event.key !== "Tab") {
    return;
  }

  const elements = focusableIn(root);
  const first = elements[0];
  const last = elements[elements.length - 1];

  if (first === undefined || last === undefined) {
    event.preventDefault();
    return;
  }

  const active = root.ownerDocument.activeElement;

  if (event.shiftKey && (active === first || !root.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !root.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

export interface DialogProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose" | "onCancel"> {
  open: boolean;
  onClose: () => void;
  initialFocus?: RefObject<HTMLElement | null>;
}

export function Dialog({
  open,
  onClose,
  initialFocus,
  className,
  children,
  onKeyDown,
  onClick,
  ...props
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (dialog === null) {
      return;
    }

    if (open && !dialog.open) {
      const active = dialog.ownerDocument.activeElement;
      opener.current = active instanceof HTMLElement ? active : null;
      dialog.showModal();
      initialFocus?.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
      opener.current?.focus();
      opener.current = null;
    }
  }, [open, initialFocus]);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    onKeyDown?.(event);

    if (!event.defaultPrevented) {
      trapFocus(event, event.currentTarget);
    }
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    onClick?.(event);

    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      className={cx(
        dialogClassName,
        "m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] p-0 backdrop:bg-ink/55 [&:not([open])]:hidden",
        className,
      )}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      {...props}
    >
      {children}
    </dialog>
  );
}
