import { createApiClient } from "@multitenant/api-client";
import { beforeAll, describe, expect, it } from "vitest";

import type { StorefrontApi } from "~/lib/api.server";

import type { Cart } from "./cart";

const CART_ID = "9b2f7d0e-3c4a-4e1b-8f5d-6a7b8c9d0e1f";
const KEY = "0b6f4c1e-7c55-4c1f-9d0a-2f3b6f1c9a10";
const NEW_KEY = "5d0e8a1f-2b3c-4d5e-8f60-718293a4b5c6";

type CartSessionModule = typeof import("./cart-session.server");

let createCartSession: CartSessionModule["createCartSession"];

beforeAll(async () => {
  process.env.SESSION_SECRET ??= "test-session-secret-at-least-32-characters";
  ({ createCartSession } = await import("./cart-session.server"));
});

function cart(id: string): Cart {
  return {
    id,
    version: 1,
    is_guest: true,
    currency: "PLN",
    items: [],
    items_count: 0,
    subtotal: { amount: 0, currency: "PLN" },
    shipping: { amount: 0, currency: "PLN" },
    total: { amount: 0, currency: "PLN" },
    expires_at: "2026-12-31T00:00:00Z",
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fakeApi(respond: (request: Request) => Response) {
  const requests: Request[] = [];
  const api: StorefrontApi = createApiClient({
    baseUrl: "http://api.example.test/",
    scope: { "X-Store-Domain": "druk.example.test" },
    fetch: async (request) => {
      requests.push(request);
      return respond(request);
    },
  });

  return { api, requests };
}

const signal = new AbortController().signal;

describe("createCartSession", () => {
  it("opens the first cart with the browser's idempotency key", async () => {
    const { api, requests } = fakeApi((request) =>
      request.method === "POST" && new URL(request.url).pathname === "/api/v1/carts"
        ? json({ data: cart(CART_ID) }, 201)
        : json({ data: cart(CART_ID) }),
    );
    const session = createCartSession(api, { id: null, key: KEY }, signal);

    await session.add(7, 1);

    const opened = requests.find((request) => new URL(request.url).pathname === "/api/v1/carts");
    expect(opened?.headers.get("Idempotency-Key")).toBe(KEY);
    expect(session.stored).toEqual({ id: CART_ID, key: KEY });
    expect(session.changed).toBe(true);
  });

  it("issues a key once for a browser that has none, so the cookie can keep it", () => {
    const { api } = fakeApi(() => json({}, 500));
    const session = createCartSession(api, { id: null, key: null }, signal, () => NEW_KEY);

    expect(session.stored).toEqual({ id: null, key: NEW_KEY });
    expect(session.changed).toBe(true);
  });

  it("changes nothing for a browser that already has its cart and key", () => {
    const { api } = fakeApi(() => json({}, 500));
    const session = createCartSession(api, { id: CART_ID, key: KEY }, signal);

    expect(session.changed).toBe(false);
  });

  it("drops the cart and rotates the key on sign out", () => {
    const { api } = fakeApi(() => json({}, 500));
    const session = createCartSession(api, { id: CART_ID, key: KEY }, signal, () => NEW_KEY);

    session.reset();

    expect(session.stored).toEqual({ id: null, key: NEW_KEY });
  });

  it("starts a new cart when the stored one was already checked out", async () => {
    const NEXT_ID = "00000000-0000-4000-8000-000000000001";
    const { api } = fakeApi((request) => {
      const path = new URL(request.url).pathname;

      if (path === `/api/v1/carts/${CART_ID}/items`) {
        return json({ message: "Koszyk jest zamknięty.", reason: "cart_checked_out" }, 409);
      }

      return json({ data: cart(NEXT_ID) }, path === "/api/v1/carts" ? 201 : 200);
    });
    const session = createCartSession(api, { id: CART_ID, key: KEY }, signal);

    await expect(session.add(7, 1)).resolves.toMatchObject({ id: NEXT_ID });
    expect(session.id).toBe(NEXT_ID);
  });
});
