import { type StorePreset, storeThemePreset } from "@multitenant/ui";
import { useRouteLoaderData } from "react-router";

import type { loader } from "~/root";

import type { Storefront } from "./storefront";

export function useStorefront(): Storefront {
  const data = useRouteLoaderData<typeof loader>("root");

  if (data === undefined) {
    throw new Error("useStorefront must be used below the root route after its loader succeeded.");
  }

  return data.store;
}

export function useStorePreset(): StorePreset {
  return storeThemePreset(useStorefront().theme);
}
