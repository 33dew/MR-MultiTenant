import { unwrap } from "@multitenant/api-client";
import { data } from "react-router";

import type { StorefrontApi } from "~/lib/api.server";
import { orSignedOut } from "~/store/storefront.server";

export async function fetchAddresses(api: StorefrontApi, signal: AbortSignal) {
  const { data: addresses } = await orSignedOut(unwrap(api.GET("/v1/me/addresses", { signal })));

  return addresses;
}

export async function fetchAddress(api: StorefrontApi, id: string, signal: AbortSignal) {
  const address = (await fetchAddresses(api, signal)).find((item) => String(item.id) === id);

  if (address === undefined) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return address;
}
