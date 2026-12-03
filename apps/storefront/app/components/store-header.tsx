import { StoreLogo } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Link } from "react-router";

import type { Storefront } from "~/store/storefront";

export interface StoreHeaderProps {
  store: Storefront;
  navigation?: ReactNode;
}

export function StoreHeader({ store, navigation }: StoreHeaderProps) {
  return (
    <header className="border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-16 max-w-content items-center gap-8 px-4 sm:px-6">
        <Link
          to="/"
          className="shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <StoreLogo name={store.name} logoUrl={store.logoUrl} />
        </Link>
        {navigation !== undefined && (
          <nav aria-label="Kategorie" className="min-w-0 flex-1 overflow-x-auto">
            {navigation}
          </nav>
        )}
      </div>
    </header>
  );
}
