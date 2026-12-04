import { isApiError, unwrap } from "@multitenant/api-client";
import { requestedNextPath, safeNextPath } from "@multitenant/session";
import {
  Alert,
  BrandScope,
  Button,
  StoreLogo,
  storePresetDetails,
  storePresets,
  TextField,
} from "@multitenant/ui";
import { data, Form, redirect, useNavigation, useSearchParams } from "react-router";

import { LogoMark } from "~/components/admin-icons";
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
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/login";

export async function loader({ request, url }: Route.LoaderArgs) {
  const session = await sessionFrom(request);

  if (tokenOf(session) !== null) {
    throw redirect(safeNextPath(url.searchParams.get("next"), nextPathOptions));
  }

  return { host: url.host };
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

export default function Login({ loaderData, actionData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const pending = navigation.state === "submitting" && navigation.formAction?.startsWith("/login");
  const fieldClassName = "h-10! text-sm!";

  return (
    <div className="grid min-h-dvh bg-sunk lg:grid-cols-[35rem_minmax(0,1fr)]">
      <main
        aria-labelledby="login-title"
        className="flex flex-col justify-between gap-12 border-line bg-bg px-6 py-10 sm:px-18 sm:py-16 lg:border-r"
      >
        <p className="flex items-center gap-2.5">
          <LogoMark size={24} />
          <strong className="text-[0.9375rem]">MultiTenant</strong>
          <span className="mono text-ink-3">panel</span>
        </p>

        <Form method="post" className="flex w-full max-w-90 flex-col gap-4">
          <h1
            id="login-title"
            className="mb-1 text-[1.625rem] leading-tight font-[650] tracking-[-0.015em]"
          >
            Zaloguj się do panelu
          </h1>
          {actionData !== undefined && (
            <Alert tone="danger" title={actionData.message}>
              {Object.keys(actionData.errors).length === 0
                ? "Sprawdź dane i spróbuj ponownie. Zbyt wiele prób z rzędu chwilowo blokuje logowanie."
                : "Uzupełnij zaznaczone pola."}
            </Alert>
          )}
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
            inputClassName={fieldClassName}
          />
          <TextField
            label="Hasło"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={actionData?.errors.password}
            inputClassName={fieldClassName}
          />
          <Button type="submit" disabled={pending} className="h-10 text-sm">
            {pending ? "Logowanie…" : "Zaloguj się"}
          </Button>
          <p className="text-xs text-ink-2">
            Konto administratora zakłada właściciel. Klienci sklepów logują się w sklepie, nie
            tutaj.
          </p>
        </Form>

        <span className="mono text-ink-3">{loaderData.host}</span>
      </main>

      <div aria-hidden="true" className="hidden flex-col justify-center gap-8 p-12 lg:flex">
        <p className="max-w-md text-[1.375rem] leading-snug font-[650] tracking-[-0.01em] text-ink-2">
          Jeden katalog, jedna baza, wiele sklepów. Każdy ze swoją domeną i motywem.
        </p>
        <div className="grid max-w-2xl grid-cols-3 gap-4">
          {storePresets.map((preset) => (
            <BrandScope
              key={preset}
              theme={{ preset, accent: null, accentDark: null }}
              className="flex min-w-0 flex-col gap-3 overflow-hidden border border-line bg-surface p-4"
            >
              <StoreLogo name={storePresetDetails[preset].label} preset={preset} />
              <span className="h-2 w-2/3 bg-line" />
              <span className="h-2 w-1/2 bg-line" />
              <span className="mt-2 h-7 w-24 bg-accent" />
            </BrandScope>
          ))}
        </div>
      </div>
    </div>
  );
}
