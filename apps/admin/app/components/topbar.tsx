import { Breadcrumbs } from "@multitenant/ui";
import { useMatches, useRouteLoaderData } from "react-router";

import { collectCrumbs } from "~/lib/crumbs";
import type { loader as rootLoader } from "~/root";

import { AccountMenu } from "./account-menu";
import { StoreSwitcher, type StoreSwitcherProps } from "./store-switcher";

export interface TopbarProps extends StoreSwitcherProps {
  user: { name: string; email: string } | null;
}

export function Topbar({ user, ...switcher }: TopbarProps) {
  const crumbs = collectCrumbs(useMatches());
  const colorScheme = useRouteLoaderData<typeof rootLoader>("root")?.colorScheme ?? "system";

  return (
    <header className="flex min-h-13 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-bg px-4 py-2.5 sm:px-6">
      {crumbs.length > 0 && <Breadcrumbs items={crumbs} label="Ścieżka" className="min-w-0" />}
      <span className="flex-1" />
      <StoreSwitcher {...switcher} />
      {user !== null && <AccountMenu user={user} colorScheme={colorScheme} />}
    </header>
  );
}
