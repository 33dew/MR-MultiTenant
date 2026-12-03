import { createApiClient } from "@multitenant/api-client";

function apiUrl(): string {
  const url = process.env.API_URL;

  if (url === undefined || url === "") {
    throw new Error(
      "API_URL is not set. Point it at the API, e.g. http://api.multitenant.localhost.",
    );
  }

  return url;
}

export const api = createApiClient({ baseUrl: apiUrl() });
