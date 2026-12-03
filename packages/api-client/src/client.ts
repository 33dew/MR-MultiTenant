import createClient, { type Client } from "openapi-fetch";

import { ApiError, ApiUnavailableError } from "./errors";
import type { paths } from "./schema";
import type { ScopedPaths } from "./scoped-paths";

export type ApiClient<Header extends string = never> = Client<ScopedPaths<paths, Header>>;

export interface ApiClientOptions<Header extends string> {
  baseUrl: string;
  scope?: Readonly<Record<Header, string>>;
  headers?: Readonly<Record<string, string | undefined>>;
  fetch?: (request: Request) => Promise<Response>;
}

export function createApiClient<Header extends string = never>({
  baseUrl,
  scope,
  headers,
  fetch,
}: ApiClientOptions<Header>): ApiClient<Header> {
  const url = new URL(baseUrl);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TypeError(`The API URL must use http or https, got "${baseUrl}".`);
  }

  return createClient<ScopedPaths<paths, Header>>({
    baseUrl: `${url.origin}${url.pathname.replace(/\/+$/, "")}/api`,
    headers: { ...headers, ...scope, Accept: "application/json" },
    fetch: async (request) => {
      try {
        return await (fetch === undefined ? globalThis.fetch(request) : fetch(request));
      } catch (error) {
        throw request.signal.aborted ? request.signal.reason : new ApiUnavailableError(error);
      }
    },
  });
}

const BODYLESS_STATUSES = new Set([204, 205]);

interface ApiResult {
  data?: unknown;
  error?: unknown;
  response: Response;
}

export async function unwrap<Result extends ApiResult>(
  request: Promise<Result>,
): Promise<Exclude<Result["data"], undefined>> {
  const result = await request;

  if (!result.response.ok) {
    throw ApiError.fromResponse(result.response, result.error);
  }

  if (result.data === undefined && !BODYLESS_STATUSES.has(result.response.status)) {
    throw new ApiError(result.response.status, "The API returned an empty response.");
  }

  return result.data as Exclude<Result["data"], undefined>;
}
