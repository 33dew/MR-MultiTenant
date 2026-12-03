import { unwrap } from "@multitenant/api-client";
import { Badge, Button, cx } from "@multitenant/ui";
import { Form, NavLink, Outlet, redirect } from "react-router";

import { customerLoginHref, LOGOUT_PATH } from "~/account/paths";
import { accountSections } from "~/account/sections";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/account-layout";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, signedIn } = storefrontOf(context);

  if (!signedIn) {
    throw redirect(customerLoginHref(url));
  }

  const { data: customer } = await orSignedOut(
    unwrap(api.GET("/v1/me", { signal: request.signal })),
  );

  return { customer };
}

export default function AccountLayout() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display-lg">Moje konto</h1>
        <Form method="post" action={LOGOUT_PATH}>
          <Button type="submit" variant="secondary" size="sm">
            Wyloguj się
          </Button>
        </Form>
      </header>
      <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
        <nav aria-label="Konto">
          <ul className="flex gap-2 overflow-x-auto md:flex-col">
            {accountSections.map((section) => (
              <li key={section.to} className="shrink-0">
                {section.available ? (
                  <NavLink
                    to={section.to}
                    end
                    className={({ isActive }) =>
                      cx(
                        "flex h-10 items-center rounded-md px-3 text-body-sm",
                        isActive
                          ? "bg-canvas-soft font-medium text-ink"
                          : "text-ink-mute hover:bg-canvas-soft hover:text-ink",
                      )
                    }
                  >
                    {section.label}
                  </NavLink>
                ) : (
                  <span className="flex h-10 items-center gap-2 px-3 text-body-sm text-ink-mute">
                    {section.label}
                    <Badge>Wkrótce</Badge>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
