import { useRouteLoaderData } from "react-router";

import type { loader } from "~/routes/store-layout";

import type { Category } from "./categories";

export function useCategories(): Category[] {
  return useRouteLoaderData<typeof loader>("routes/store-layout")?.categories ?? [];
}
