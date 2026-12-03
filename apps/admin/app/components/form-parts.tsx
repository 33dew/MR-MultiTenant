import { Alert, Button, type ButtonProps, buttonClassName, cx } from "@multitenant/ui";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Form, Link, useActionData, useLocation, useNavigation } from "react-router";

import type { FormFailure } from "~/lib/form-errors";

export function FailureAlert({ failure }: { failure: FormFailure | undefined }) {
  if (failure === undefined) {
    return null;
  }

  return <Alert tone="danger">{failure.message}</Alert>;
}

export interface SubmitButtonProps extends Omit<ButtonProps, "type" | "name" | "value"> {
  intent: string;
  pendingLabel: string;
}

export function SubmitButton({
  intent,
  pendingLabel,
  children,
  disabled,
  ...props
}: SubmitButtonProps) {
  const navigation = useNavigation();
  const pending =
    navigation.state === "submitting" && navigation.formData?.get("intent") === intent;

  return (
    <Button
      type="submit"
      name="intent"
      value={intent}
      disabled={disabled === true || pending}
      {...props}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}

export interface FormSectionProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <fieldset
      className={cx(
        "grid gap-6 border-hairline border-t pt-8 first:border-t-0 first:pt-0 lg:grid-cols-[16rem_1fr]",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <legend className="text-heading-sm">{title}</legend>
        {description !== undefined && <p className="text-body-sm text-ink-mute">{description}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </fieldset>
  );
}

export function FieldMessages({ messages }: { messages: readonly string[] }) {
  if (messages.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-col gap-1 text-caption text-danger">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}

export interface ConfirmFormProps {
  label: string;
  accessibleLabel?: string;
  confirmation: string;
  confirmLabel: string;
  pendingLabel: string;
  hiddenFields?: Record<string, string>;
  intent: string;
  size?: "sm" | "md";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function confirmationRequested(
  actionData: unknown,
  intent: string,
  hiddenFields: Record<string, string>,
): boolean {
  if (!isRecord(actionData) || actionData.status !== 409 || actionData.intent !== intent) {
    return false;
  }

  const values = actionData.values;

  return Object.entries(hiddenFields).every(([name, value]) => {
    const submitted: unknown = isRecord(values) ? values[name] : undefined;

    return Array.isArray(submitted) && submitted[0] === value;
  });
}

function HiddenFields({ fields }: { fields: Record<string, string> }) {
  return Object.entries(fields).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
}

export function ConfirmForm({
  label,
  accessibleLabel,
  confirmation,
  confirmLabel,
  pendingLabel,
  hiddenFields = {},
  intent,
  size = "md",
}: ConfirmFormProps) {
  const requested = confirmationRequested(useActionData(), intent, hiddenFields);
  const [open, setOpen] = useState(requested);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (requested) {
      setOpen(true);
    }
  }, [requested]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    if (open && event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  };

  return (
    <div className="relative">
      <Form method="post">
        <HiddenFields fields={hiddenFields} />
        <Button
          ref={trigger}
          type="submit"
          name="intent"
          value={intent}
          variant="danger"
          size={size}
          aria-label={accessibleLabel}
          aria-expanded={open}
          aria-controls={panelId}
          onKeyDown={closeOnEscape}
          onClick={(event) => {
            event.preventDefault();
            setOpen((current) => !current);
          }}
        >
          {label}
        </Button>
      </Form>
      {open && (
        <Form
          id={panelId}
          method="post"
          onKeyDown={closeOnEscape}
          className={cx(
            "absolute z-20 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-md border border-hairline bg-surface-raised p-4 shadow-floating",
            size === "sm" ? "left-0" : "right-0",
          )}
        >
          <p className="text-body-sm text-ink">{confirmation}</p>
          <HiddenFields fields={hiddenFields} />
          <input type="hidden" name="confirmed" value="yes" />
          <div className="flex flex-wrap gap-2">
            <SubmitButton intent={intent} pendingLabel={pendingLabel} variant="danger" size="sm">
              {confirmLabel}
            </SubmitButton>
            <Link
              to={`${location.pathname}${location.search}`}
              replace
              preventScrollReset
              className={buttonClassName({ variant: "ghost", size: "sm" })}
              onClick={(event) => {
                event.preventDefault();
                close();
              }}
            >
              Nie
            </Link>
          </div>
        </Form>
      )}
    </div>
  );
}

export interface DeleteFormProps
  extends Omit<ConfirmFormProps, "confirmLabel" | "pendingLabel" | "intent"> {
  intent?: string;
}

export function DeleteForm({ intent = "delete", ...props }: DeleteFormProps) {
  return (
    <ConfirmForm {...props} intent={intent} confirmLabel="Tak, usuń" pendingLabel="Usuwanie…" />
  );
}
