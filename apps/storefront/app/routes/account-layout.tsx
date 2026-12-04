import { unwrap } from "@multitenant/api-client";
import { Button } from "@multitenant/ui";
import { Form, NavLink, Outlet, redirect } from "react-router";

import { customerLoginHref, LOGOUT_PATH } from "~/account/paths";
import { fullName } from "~/account/profile";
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

export default function AccountLayout({ loaderData }: Route.ComponentProps) {
  return (
    <main className="shell pt-8 md:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div className="flex flex-col gap-2">
          <p className="eyebrow text-ink-2">Twoje konto</p>
          <h1 className="heading text-h1">{fullName(loaderData.customer)}</h1>
        </div>
        <p className="text-sm text-ink-2">Jedno konto działa we wszystkich naszych sklepach.</p>
      </header>
      <div className="mt-8 flex flex-wrap items-start gap-x-14 gap-y-8">
        <nav
          aria-label="Konto"
          className="flex w-full flex-col gap-0.5 md:max-w-60 md:flex-[1_1_200px]"
        >
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 md:flex-col md:gap-0.5">
            {accountSections.map((section) => (
              <li key={section.to} className="shrink-0">
                <NavLink
                  to={section.to}
                  end={section.end}
                  className="flex border border-transparent px-3 py-2.5 text-ink no-underline hover:bg-sunk aria-[current=page]:border-line aria-[current=page]:bg-surface aria-[current=page]:font-semibold"
                >
                  {section.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Form
            method="post"
            action={LOGOUT_PATH}
            className="mt-3 border-t border-line pt-3 max-md:hidden"
          >
            <Button type="submit" variant="ghost" size="sm">
              Wyloguj się
            </Button>
          </Form>
        </nav>
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-16">
          <Outlet />
        </div>
      </div>
      <Form
        method="post"
        action={LOGOUT_PATH}
        className="mt-12 border-t border-line pt-4 md:hidden"
      >
        <Button type="submit" variant="ghost" size="sm">
          Wyloguj się
        </Button>
      </Form>
    </main>
  );
}
