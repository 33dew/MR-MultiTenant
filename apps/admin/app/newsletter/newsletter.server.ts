import { ApiError, unwrap } from "@multitenant/api-client";

import type { AdminApi } from "~/lib/api.server";

import type { NewsletterFilters } from "./newsletter-data";

function query({ search, status }: NewsletterFilters) {
  return {
    status: status ?? undefined,
    search: search === "" ? undefined : search,
  };
}

export async function listSubscribers(
  api: AdminApi,
  storeId: number,
  filters: NewsletterFilters,
  signal: AbortSignal,
) {
  return unwrap(
    api.GET("/v1/admin/stores/{store}/newsletter/subscriptions", {
      params: { path: { store: storeId }, query: { ...query(filters), page: filters.page } },
      signal,
    }),
  );
}

export async function exportSubscribers(
  api: AdminApi,
  storeId: number,
  filters: NewsletterFilters,
  signal: AbortSignal,
): Promise<Response> {
  const { response, error } = await api.GET(
    "/v1/admin/stores/{store}/newsletter/subscriptions/export",
    { params: { path: { store: storeId }, query: query(filters) }, parseAs: "stream", signal },
  );

  if (!response.ok || response.body === null) {
    throw ApiError.fromResponse(response, error);
  }

  return response;
}
