import { isApiError, unwrap } from "@multitenant/api-client";
import { requestedNextPath, safeNextPath } from "@multitenant/session";
import { Alert, Button, TextField } from "@multitenant/ui";
import { data, Form, redirect, useNavigation, useSearchParams } from "react-router";

import { adminApi } from "~/lib/api.server";
import { loginFailure, parseLogin } from "~/lib/login";
import { nextPathOptions } from "~/lib/redirects";
import {
  commitSession,
  commitStoreScope,
  sessionFrom,
  signIn,
  tokenOf,
} from "~/lib/session.server";
import { APP_NAME, pageTitle } from "~/navigation";

import type { Route } from "./+types/login";

export async function loader({ request, url }: Route.LoaderArgs) {
  const session = await sessionFrom(request);

  if (tokenOf(session) !== null) {
    throw redirect(safeNextPath(url.searchParams.get("next"), nextPathOptions));
  }

  return null;
}

export function meta() {
  return [{ title: pageTitle("Logowanie") }];
}

export async function action({ request, url }: Route.ActionArgs) {
  const form = await request.formData();
  const parsed = parseLogin(form);

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  const api = adminApi({ request, token: null, storeId: null });

  try {
    const { data: issued } = await unwrap(
      api.POST("/v1/admin/auth/login", {
        body: { email: parsed.email, password: parsed.password },
        signal: request.signal,
      }),
    );
    const session = await sessionFrom(request);

    signIn(session, issued.token);

    const headers = new Headers();

    headers.append("Set-Cookie", await commitSession(session));
    headers.append("Set-Cookie", await commitStoreScope(null));

    return redirect(requestedNextPath(form, url, nextPathOptions), { headers });
  } catch (error) {
    const failure = loginFailure(error, parsed.email);

    if (failure === null) {
      throw error;
    }

    return data(failure, { status: isApiError(error, 429) ? 429 : 422 });
  }
}

export default function Login({ actionData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const pending = navigation.state === "submitting" && navigation.formAction?.startsWith("/login");

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas-soft px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
        <div className="flex flex-col gap-1">
          <p className="text-caption font-medium text-ink-mute">{APP_NAME}</p>
          <h1 className="text-heading-md text-ink">Zaloguj się do panelu</h1>
        </div>
        {actionData !== undefined && <Alert tone="danger">{actionData.message}</Alert>}
        <Form method="post" className="flex flex-col gap-5">
          <input type="hidden" name="next" value={searchParams.get("next") ?? ""} />
          <TextField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="username"
            required
            autoFocus
            defaultValue={actionData?.email}
            error={actionData?.errors.email}
          />
          <TextField
            label="Hasło"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={actionData?.errors.password}
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Logowanie…" : "Zaloguj się"}
          </Button>
        </Form>
      </div>
    </main>
  );
}
