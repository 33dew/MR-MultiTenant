import { describe, expect, it } from "vitest";

import { createApiClient, unwrap } from "./client";
import { ApiError, ApiUnavailableError, isApiError, isConflict } from "./errors";
import type { StoreResource } from "./index";

const store: StoreResource = {
  id: 1,
  slug: "druk-3d",
  name: "Druk 3D",
  currency: "PLN",
  locale: "pl",
  theme: { accent: "#ff6b2c", accent_dark: null, preset: "druk" },
  logo_url: null,
  is_primary: true,
  url: "http://multitenant.localhost",
  seo: {
    title_template: null,
    meta_description: null,
    og_image: null,
    is_indexable: true,
    organization: {
      name: null,
      vat_id: null,
      street_address: null,
      postal_code: null,
      city: null,
      country_code: null,
      email: null,
      phone: null,
      social_links: [],
    },
  },
};

function json(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
}

function clientReturning(response: Response | Error) {
  const requests: Request[] = [];
  const client = createApiClient({
    baseUrl: "http://api.example.test/",
    fetch: async (request) => {
      requests.push(request);

      if (response instanceof Error) {
        throw response;
      }

      return response;
    },
  });

  return { client, requests };
}

const getStore = (client: ReturnType<typeof createApiClient>, host = "druk.example.test") =>
  client.GET("/v1/store", { params: { header: { "X-Store-Domain": host } } });

describe("createApiClient", () => {
  it("calls the versioned API under /api with JSON and store headers", async () => {
    const { client, requests } = clientReturning(json({ data: store }));

    await unwrap(getStore(client, "auto.example.test"));

    const [request] = requests;
    expect(request?.url).toBe("http://api.example.test/api/v1/store");
    expect(request?.headers.get("Accept")).toBe("application/json");
    expect(request?.headers.get("X-Store-Domain")).toBe("auto.example.test");
  });

  it("keeps a path prefix of the base URL", async () => {
    const requests: Request[] = [];
    const client = createApiClient({
      baseUrl: "https://example.test/backend//",
      fetch: async (request) => {
        requests.push(request);
        return json({ data: store });
      },
    });

    await unwrap(getStore(client));

    expect(requests[0]?.url).toBe("https://example.test/backend/api/v1/store");
  });

  it("sends scope headers on every request so callers can leave them out", async () => {
    const requests: Request[] = [];
    const client = createApiClient({
      baseUrl: "http://api.example.test",
      scope: { "X-Store-Domain": "zabawki.example.test" },
      fetch: async (request) => {
        requests.push(request);
        return json({ data: store });
      },
    });

    await unwrap(client.GET("/v1/store"));

    expect(requests[0]?.headers.get("X-Store-Domain")).toBe("zabawki.example.test");
  });

  it("sends extra headers without changing the request types", async () => {
    const requests: Request[] = [];
    const client = createApiClient({
      baseUrl: "http://api.example.test",
      headers: { "X-Store-Id": "1", "X-Forwarded-For": undefined },
      fetch: async (request) => {
        requests.push(request);
        return json({ data: [] });
      },
    });

    await unwrap(client.GET("/v1/admin/products"));

    // @ts-expect-error X-Store-Id is still required by the categories endpoint
    await unwrap(client.GET("/v1/admin/categories")).catch(() => undefined);

    expect(requests[0]?.headers.get("X-Store-Id")).toBe("1");
    expect(requests[0]?.headers.has("X-Forwarded-For")).toBe(false);
  });

  it("lets a request override a scope header", async () => {
    const requests: Request[] = [];
    const client = createApiClient({
      baseUrl: "http://api.example.test",
      scope: { "X-Store-Id": "1" },
      fetch: async (request) => {
        requests.push(request);
        return json({ data: [] });
      },
    });

    await unwrap(client.GET("/v1/admin/categories", { params: { header: { "X-Store-Id": 2 } } }));

    expect(requests[0]?.headers.get("X-Store-Id")).toBe("2");
  });

  it("still requires headers that are not scoped", () => {
    const { client } = clientReturning(json({ data: store }));

    // @ts-expect-error X-Store-Domain is required without a scope header
    expect(() => client.GET("/v1/store").catch(() => undefined)).not.toThrow();
  });

  it.each(["ftp://api.example.test", "not a url"])("rejects the base URL %s", (baseUrl) => {
    expect(() => createApiClient({ baseUrl })).toThrow(TypeError);
  });
});

describe("unwrap", () => {
  it("returns the parsed body of a successful response", async () => {
    const { client } = clientReturning(json({ data: store }));

    await expect(unwrap(getStore(client))).resolves.toEqual({ data: store });
  });

  it("turns an error response into an ApiError with the API message", async () => {
    const { client } = clientReturning(json({ message: "Store not found." }, { status: 404 }));

    const error = await unwrap(getStore(client)).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: "Store not found." });
    expect(isApiError(error, 404)).toBe(true);
    expect(isApiError(error, 500)).toBe(false);
  });

  it("keeps Laravel validation errors and drops malformed messages", async () => {
    const { client } = clientReturning(
      json(
        {
          message: "The email field is required.",
          errors: { email: ["The email field is required.", 42], name: "not a list" },
        },
        { status: 422 },
      ),
    );

    const error = await unwrap(getStore(client)).catch((caught: unknown) => caught);

    expect(error).toMatchObject({
      status: 422,
      validationErrors: { email: ["The email field is required."] },
    });
  });

  it("reads the Retry-After delay of a throttled request", async () => {
    const { client } = clientReturning(
      new Response(JSON.stringify({ message: "Too Many Attempts." }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "42" },
      }),
    );

    await expect(unwrap(getStore(client))).rejects.toMatchObject({ status: 429, retryAfter: 42 });
  });

  it("reads the reason of a conflict so callers do not match on the message", async () => {
    const { client } = clientReturning(
      json({ message: "Koszyk zmienił się.", reason: "cart_changed" }, { status: 409 }),
    );

    const error = await unwrap(getStore(client)).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 409, reason: "cart_changed" });
    expect(isConflict(error, "cart_changed")).toBe(true);
    expect(isConflict(error, "cart_checked_out")).toBe(false);
    expect(isConflict(error)).toBe(true);
  });

  it("keeps the reason only for conflicts", async () => {
    const { client } = clientReturning(
      json({ message: "Błąd.", reason: "cart_changed" }, { status: 422 }),
    );

    await expect(unwrap(getStore(client))).rejects.toMatchObject({ status: 422, reason: null });
  });

  it("ignores a Retry-After date", async () => {
    const { client } = clientReturning(
      new Response(null, {
        status: 503,
        headers: { "Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT" },
      }),
    );

    await expect(unwrap(getStore(client))).rejects.toMatchObject({ retryAfter: null });
  });

  it("falls back to the status text when the body is not JSON", async () => {
    const { client } = clientReturning(
      new Response("<html>Bad gateway</html>", { status: 502, statusText: "Bad Gateway" }),
    );

    await expect(unwrap(getStore(client))).rejects.toMatchObject({
      status: 502,
      message: "Bad Gateway",
      validationErrors: {},
    });
  });

  it("describes the status when there is neither a message nor a status text", async () => {
    const { client } = clientReturning(new Response(null, { status: 500 }));

    await expect(unwrap(getStore(client))).rejects.toThrow("API request failed with status 500.");
  });

  it("wraps network failures in ApiUnavailableError", async () => {
    const failure = new TypeError("fetch failed");
    const { client } = clientReturning(failure);

    const error = await unwrap(getStore(client)).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiUnavailableError);
    expect(error).toMatchObject({ cause: failure });
    expect(isApiError(error)).toBe(false);
  });

  it.each([
    ["the default AbortError", undefined],
    ["a custom reason", new Error("Navigation cancelled")],
  ])("lets an aborted request propagate with %s", async (_, reason) => {
    const controller = new AbortController();
    controller.abort(reason);
    const client = createApiClient({
      baseUrl: "http://api.example.test",
      fetch: async (request) => {
        throw request.signal.reason;
      },
    });

    const error = await unwrap(
      client.GET("/v1/store", {
        params: { header: { "X-Store-Domain": "druk.example.test" } },
        signal: controller.signal,
      }),
    ).catch((caught: unknown) => caught);

    expect(error).toBe(controller.signal.reason);
    expect(error).not.toBeInstanceOf(ApiUnavailableError);
  });

  it("rejects a successful response without a body", async () => {
    const { client } = clientReturning(new Response(null, { status: 200 }));

    await expect(unwrap(getStore(client))).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      message: "The API returned an empty response.",
    });
  });
});
