import { describe, expect, it } from "vitest";

import { createApiClient, unwrap } from "./client";
import { ApiError, ApiUnavailableError, isApiError } from "./errors";
import type { StoreResource } from "./index";

const store: StoreResource = {
  id: 1,
  slug: "druk-3d",
  name: "Druk 3D",
  currency: "PLN",
  locale: "pl",
  theme: { accent: "#ff6b2c", accent_dark: null },
  logo_url: null,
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
