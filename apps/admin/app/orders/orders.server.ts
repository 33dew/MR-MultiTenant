import { unwrap } from "@multitenant/api-client";
import type { OrderStatus } from "@multitenant/ui";

import type { AdminApi } from "~/lib/api.server";
import { ADMIN_PAGE_SIZE } from "~/lib/list-params";

import { type OrderFilters, orderQuery } from "./order-filters";

export function listOrders(api: AdminApi, filters: OrderFilters, signal: AbortSignal) {
  return unwrap(
    api.GET("/v1/admin/orders", {
      params: { query: orderQuery(filters, ADMIN_PAGE_SIZE) },
      signal,
    }),
  );
}

export async function getOrder(api: AdminApi, id: number, signal: AbortSignal) {
  const { data } = await unwrap(
    api.GET("/v1/admin/orders/{order}", { params: { path: { order: id } }, signal }),
  );

  return data;
}

export async function changeOrderStatus(
  api: AdminApi,
  id: number,
  status: OrderStatus,
  signal: AbortSignal,
) {
  const { data } = await unwrap(
    api.PATCH("/v1/admin/orders/{order}/status", {
      params: { path: { order: id } },
      body: { status },
      signal,
    }),
  );

  return data;
}
