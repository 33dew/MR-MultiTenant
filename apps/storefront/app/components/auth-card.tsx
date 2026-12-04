import { Alert, Button, Tabs } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Form, useNavigation } from "react-router";

import { LOGIN_PATH, REGISTER_PATH, withNext } from "~/account/paths";

export type AuthMode = "login" | "register";

export interface AuthCardProps {
  mode: AuthMode;
  next: string | null;
  failure: string | undefined;
  submitLabel: string;
  pendingLabel: string;
  footer: ReactNode;
  children: ReactNode;
}

const failureTitles: Record<AuthMode, string> = {
  login: "Nie udało się zalogować",
  register: "Nie udało się założyć konta",
};

export function AuthCard({
  mode,
  next,
  failure,
  submitLabel,
  pendingLabel,
  footer,
  children,
}: AuthCardProps) {
  const navigation = useNavigation();
  const action = withNext(mode === "login" ? LOGIN_PATH : REGISTER_PATH, next);
  const pending = navigation.state === "submitting" && navigation.formAction === action;

  return (
    <main className="shell flex w-full max-w-md! flex-1 flex-col gap-6 pt-8 md:pt-16">
      <h1 className="heading text-h1">Konto</h1>
      <Tabs
        label="Logowanie lub rejestracja"
        items={[
          { label: "Zaloguj się", href: withNext(LOGIN_PATH, next), current: mode === "login" },
          {
            label: "Załóż konto",
            href: withNext(REGISTER_PATH, next),
            current: mode === "register",
          },
        ]}
      />
      <p className="text-sm text-ink-2">To samo konto działa we wszystkich naszych sklepach.</p>
      {failure !== undefined && (
        <Alert tone="danger" title={failureTitles[mode]}>
          {failure}
        </Alert>
      )}
      <Form method="post" action={action} className="flex flex-col gap-4" noValidate>
        {next !== null && <input type="hidden" name="next" value={next} />}
        {children}
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          {pending ? pendingLabel : submitLabel}
        </Button>
      </Form>
      <p className="text-sm text-ink-2">{footer}</p>
    </main>
  );
}
