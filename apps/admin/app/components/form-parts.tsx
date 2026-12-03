import { Alert, Button, type ButtonProps, buttonClassName, cx } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Form, useNavigation } from "react-router";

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
  confirmation: string;
  confirmLabel: string;
  pendingLabel: string;
  hiddenFields?: Record<string, string>;
  intent: string;
  size?: "sm" | "md";
}

export function ConfirmForm({
  label,
  confirmation,
  confirmLabel,
  pendingLabel,
  hiddenFields = {},
  intent,
  size = "md",
}: ConfirmFormProps) {
  return (
    <details className="group relative">
      <summary
        className={cx(
          buttonClassName({ variant: "danger", size }),
          "cursor-pointer list-none [&::-webkit-details-marker]:hidden",
        )}
      >
        {label}
      </summary>
      <Form
        method="post"
        className={cx(
          "absolute z-20 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-md border border-hairline bg-surface-raised p-4 shadow-floating",
          size === "sm" ? "left-0" : "right-0",
        )}
      >
        <p className="text-body-sm text-ink">{confirmation}</p>
        {Object.entries(hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="confirmed" value="yes" />
        <SubmitButton intent={intent} pendingLabel={pendingLabel} variant="danger" size="sm">
          {confirmLabel}
        </SubmitButton>
      </Form>
    </details>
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
