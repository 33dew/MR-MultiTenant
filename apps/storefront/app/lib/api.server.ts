import { type ApiClient, createApiClient } from "@multitenant/api-client";

export type StorefrontApi = ApiClient<"X-Store-Domain">;

function apiUrl(): string {
  const url = process.env.API_URL;

  if (url === undefined || url === "") {
    throw new Error(
      "API_URL is not set. Point it at the API, e.g. http://api.multitenant.localhost.",
    );
  }

  return url;
}

const baseUrl = apiUrl();

export function storefrontApi(host: string, request: Request, token: string | null): StorefrontApi {
  return createApiClient({
    baseUrl,
    scope: { "X-Store-Domain": host },
    headers: {
      Authorization: token === null ? undefined : `Bearer ${token}`,
      "X-Forwarded-For": request.headers.get("X-Forwarded-For") ?? undefined,
    },
  });
}
