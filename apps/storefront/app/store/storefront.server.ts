import { unwrap } from "@multitenant/api-client";
import { createContext, type MiddlewareFunction } from "react-router";

import { api } from "~/lib/api.server";

import { storeHostFromRequest } from "./host";
import { storeLoadError } from "./load-error";
import { type Storefront, toStorefront } from "./storefront";

export const storefrontContext = createContext<Storefront>();

async function fetchStorefront(host: string, signal: AbortSignal): Promise<Storefront> {
  try {
    const { data: store } = await unwrap(
      api.GET("/v1/store", { params: { header: { "X-Store-Domain": host } }, signal }),
    );

    return toStorefront(store);
  } catch (error) {
    throw storeLoadError(error, host);
  }
}

export const resolveStorefront: MiddlewareFunction<Response> = async ({ request, context }) => {
  context.set(
    storefrontContext,
    await fetchStorefront(storeHostFromRequest(request), request.signal),
  );
};
