import { unwrap } from "@multitenant/api-client";

import type { AdminApi } from "~/lib/api.server";
import { parseStoreForm } from "~/lib/forms";

export async function createStore(api: AdminApi, form: FormData) {
  const { data } = await unwrap(api.POST("/v1/admin/stores", { body: parseStoreForm(form) }));

  return data;
}

export async function updateStore(api: AdminApi, id: number, form: FormData) {
  const { data } = await unwrap(
    api.PATCH("/v1/admin/stores/{store}", {
      params: { path: { store: id } },
      body: parseStoreForm(form),
    }),
  );

  return data;
}

export async function deleteStore(api: AdminApi, id: number) {
  await unwrap(api.DELETE("/v1/admin/stores/{store}", { params: { path: { store: id } } }));
}
