import { unwrap } from "@multitenant/api-client";
import { createContext, type MiddlewareFunction, type RouterContextProvider } from "react-router";

import { fetchCategories } from "~/catalogue/catalogue.server";
import type { Category } from "~/catalogue/categories";
import { type StorefrontApi, storefrontApi } from "~/lib/api.server";

import { storeHostFromRequest } from "./host";
import { storeLoadError } from "./load-error";
import { type Storefront, toStorefront } from "./storefront";

export interface StorefrontRequest {
  store: Storefront;
  api: StorefrontApi;
  categories: () => Promise<Category[]>;
}

export const storefrontContext = createContext<StorefrontRequest>();

export const resolveStorefront: MiddlewareFunction<Response> = async ({ request, context }) => {
  const host = storeHostFromRequest(request);
  const api = storefrontApi(host, request);

  try {
    const { data } = await unwrap(api.GET("/v1/store", { signal: request.signal }));
    let categories: Promise<Category[]> | undefined;

    context.set(storefrontContext, {
      store: toStorefront(data),
      api,
      categories: () => {
        categories ??= fetchCategories(api, request.signal);
        return categories;
      },
    });
  } catch (error) {
    throw storeLoadError(error, host);
  }
};

export function storefrontOf(context: Readonly<RouterContextProvider>): StorefrontRequest {
  return context.get(storefrontContext);
}
