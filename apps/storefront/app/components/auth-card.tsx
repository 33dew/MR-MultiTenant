import { Alert, Button } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Form, useNavigation } from "react-router";

export interface AuthCardProps {
  title: string;
  description: string;
  action: string;
  next: string | null;
  failure: string | undefined;
  submitLabel: string;
  pendingLabel: string;
  footer: ReactNode;
  children: ReactNode;
}

export function AuthCard({
  title,
  description,
  action,
  next,
  failure,
  submitLabel,
  pendingLabel,
  footer,
  children,
}: AuthCardProps) {
  const navigation = useNavigation();
  const pending = navigation.state === "submitting" && navigation.formAction === action;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-12 sm:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-display-lg">{title}</h1>
        <p className="text-body text-ink-mute">{description}</p>
      </header>
      {failure !== undefined && <Alert tone="danger">{failure}</Alert>}
      <Form method="post" action={action} className="flex flex-col gap-5" noValidate>
        {next !== null && <input type="hidden" name="next" value={next} />}
        {children}
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? pendingLabel : submitLabel}
        </Button>
      </Form>
      <p className="text-body-sm text-ink-mute">{footer}</p>
    </main>
  );
}
