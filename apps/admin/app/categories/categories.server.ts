import { unwrap } from "@multitenant/api-client";

import type { AdminCategory } from "~/lib/admin-data";
import type { AdminApi } from "~/lib/api.server";

export async function categoryTree(
  api: AdminApi,
  storeId: number,
  signal: AbortSignal,
): Promise<AdminCategory[]> {
  const { data } = await unwrap(
    api.GET("/v1/admin/categories", { params: { header: { "X-Store-Id": storeId } }, signal }),
  );

  return data;
}
