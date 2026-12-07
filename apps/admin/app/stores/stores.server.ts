import { notFound } from "~/lib/admin.server";

export function storeById<Store extends { id: number }>(
  stores: readonly Store[],
  id: string,
): Store {
  return stores.find((store) => String(store.id) === id) ?? notFound();
}
