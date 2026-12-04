import { unwrap } from "@multitenant/api-client";
import { type OrderStatus, orderStatuses } from "@multitenant/ui";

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

export async function countOrders(
  api: AdminApi,
  filters: OrderFilters,
  signal: AbortSignal,
): Promise<number> {
  const { meta } = await unwrap(
    api.GET("/v1/admin/orders", {
      params: { query: { ...orderQuery(filters, 1), page: 1 } },
      signal,
    }),
  );

  return meta.total;
}

export interface OrderStatusCounts {
  all: number;
  byStatus: Record<OrderStatus, number>;
}

export async function countOrdersByStatus(
  api: AdminApi,
  filters: OrderFilters,
  signal: AbortSignal,
): Promise<OrderStatusCounts> {
  const [all, ...counts] = await Promise.all([
    countOrders(api, { ...filters, status: null }, signal),
    ...orderStatuses.map((status) => countOrders(api, { ...filters, status }, signal)),
  ]);
  const byStatus = Object.fromEntries(
    orderStatuses.map((status, index) => [status, counts[index] ?? 0]),
  ) as Record<OrderStatus, number>;

  return { all, byStatus };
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
