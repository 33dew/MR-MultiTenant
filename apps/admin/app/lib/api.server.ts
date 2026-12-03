import { type ApiClient, createApiClient } from "@multitenant/api-client";

import { requiredEnv } from "@multitenant/session/server";

export type AdminApi = ApiClient;

export interface AdminApiOptions {
  request: Request;
  token: string | null;
  storeId: number | null;
}

const baseUrl = requiredEnv("API_URL");

export function adminApi({ request, token, storeId }: AdminApiOptions): AdminApi {
  return createApiClient({
    baseUrl,
    headers: {
      Authorization: token === null ? undefined : `Bearer ${token}`,
      "X-Store-Id": storeId === null ? undefined : String(storeId),
      "X-Forwarded-For": request.headers.get("X-Forwarded-For") ?? undefined,
    },
  });
}
