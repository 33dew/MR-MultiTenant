import { ApiError, ApiUnavailableError, isApiError, unwrap } from "@multitenant/api-client";
import { requiredEnv } from "@multitenant/session/server";
import { createCookie } from "react-router";

import type { StorefrontApi } from "~/lib/api.server";

import { type Cart, type MergeStep, mergePlan, parseCartCookie } from "./cart";

const secure = process.env.NODE_ENV === "production";

const cookie = createCookie(secure ? "__Host-shop_cart" : "shop_cart", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secure,
  secrets: [requiredEnv("SESSION_SECRET")],
  maxAge: 60 * 60 * 24 * 30,
});

export async function readCartCookie(request: Request, host: string): Promise<string | null> {
  return parseCartCookie(await cookie.parse(request.headers.get("Cookie")), host);
}

export function commitCartCookie(id: string | null, host: string): Promise<string> {
  return id === null ? cookie.serialize("", { maxAge: 0 }) : cookie.serialize({ id, host });
}

export interface ClaimResult {
  moved: number;
  failed: number;
}

export interface CartSession {
  readonly id: string | null;
  readonly changed: boolean;
  current: () => Promise<Cart | null>;
  add: (productId: number, quantity: number) => Promise<Cart>;
  update: (productId: number, quantity: number) => Promise<Cart | null>;
  remove: (productId: number) => Promise<Cart | null>;
  claim: (customerApi: StorefrontApi) => Promise<ClaimResult>;
  forget: () => void;
}

export function createCartSession(
  initialApi: StorefrontApi,
  initialId: string | null,
  signal: AbortSignal,
): CartSession {
  let api = initialApi;
  let id = initialId;
  let loaded: Promise<Cart | null> | undefined;

  const use = (cart: Cart): Cart => {
    id = cart.id;
    loaded = Promise.resolve(cart);
    return cart;
  };

  const forget = () => {
    id = null;
    loaded = Promise.resolve(null);
  };

  const open = async (): Promise<Cart> => {
    const { data } = await unwrap(api.POST("/v1/carts", { signal }));

    return data;
  };

  const fetchCart = async (cartId: string): Promise<Cart | null> => {
    try {
      const { data } = await unwrap(
        api.GET("/v1/carts/{cart}", { params: { path: { cart: cartId } }, signal }),
      );

      return data;
    } catch (error) {
      if (isApiError(error, 404)) {
        return null;
      }

      throw error;
    }
  };

  const current = (): Promise<Cart | null> => {
    loaded ??= (async () => {
      if (id === null) {
        return null;
      }

      const cart = await fetchCart(id);

      if (cart === null) {
        forget();
      }

      return cart;
    })();

    return loaded;
  };

  const reloadAfterMissing = async (error: unknown): Promise<Cart | null> => {
    if (!isApiError(error, 404)) {
      throw error;
    }

    loaded = undefined;

    return current();
  };

  const addTo = async (cartId: string, productId: number, quantity: number): Promise<Cart> => {
    const { data } = await unwrap(
      api.POST("/v1/carts/{cart}/items", {
        params: { path: { cart: cartId } },
        body: { product_id: productId, quantity },
        signal,
      }),
    );

    return data;
  };

  const setQuantity = async (cartId: string, productId: number, quantity: number) => {
    const { data } = await unwrap(
      api.PATCH("/v1/carts/{cart}/items/{product}", {
        params: { path: { cart: cartId, product: productId } },
        body: { quantity },
        signal,
      }),
    );

    return data;
  };

  const apply = (cartId: string, step: MergeStep): Promise<Cart> =>
    step.kind === "add"
      ? addTo(cartId, step.productId, step.quantity)
      : setQuantity(cartId, step.productId, step.quantity);

  return {
    get id() {
      return id;
    },
    get changed() {
      return id !== initialId;
    },
    current,
    forget,
    async add(productId, quantity) {
      if (id !== null) {
        try {
          return use(await addTo(id, productId, quantity));
        } catch (error) {
          if (!isApiError(error, 404)) {
            throw error;
          }
        }
      }

      return use(await addTo((await open()).id, productId, quantity));
    },
    async update(productId, quantity) {
      if (id === null) {
        return null;
      }

      try {
        return use(await setQuantity(id, productId, quantity));
      } catch (error) {
        return reloadAfterMissing(error);
      }
    },
    async remove(productId) {
      if (id === null) {
        return null;
      }

      try {
        const { data } = await unwrap(
          api.DELETE("/v1/carts/{cart}/items/{product}", {
            params: { path: { cart: id, product: productId } },
            signal,
          }),
        );

        return use(data);
      } catch (error) {
        return reloadAfterMissing(error);
      }
    },
    async claim(customerApi) {
      const guest = await current();

      api = customerApi;

      let target = await open();

      if (guest === null || guest.id === target.id) {
        use(target);
        return { moved: 0, failed: 0 };
      }

      const steps = mergePlan(guest, target);
      let failed = 0;

      for (const step of steps) {
        try {
          target = await apply(target.id, step);
        } catch (error) {
          if (!(error instanceof ApiError || error instanceof ApiUnavailableError)) {
            throw error;
          }

          failed += 1;
        }
      }

      use(target);

      return { moved: steps.length - failed, failed };
    },
  };
}

export async function claimCartAfterSignIn(
  cart: CartSession,
  customerApi: StorefrontApi,
): Promise<ClaimResult | null> {
  try {
    return await cart.claim(customerApi);
  } catch (error) {
    if (error instanceof ApiError || error instanceof ApiUnavailableError) {
      return null;
    }

    throw error;
  }
}
