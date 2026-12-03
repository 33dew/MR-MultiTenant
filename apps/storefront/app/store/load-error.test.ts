import { ApiError, ApiUnavailableError } from "@multitenant/api-client";
import { isRouteErrorResponse } from "react-router";
import { describe, expect, it } from "vitest";

import { storeLoadError } from "./load-error";

const host = "nieznany.multitenant.localhost";

function routeError(error: unknown) {
  const result = storeLoadError(error, host);

  if (typeof result !== "object" || result === null || !("init" in result)) {
    throw new Error("Expected a route error response.");
  }

  return result;
}

describe("storeLoadError", () => {
  it("turns an unknown store into a 404 carrying the host", () => {
    expect(routeError(new ApiError(404, "Store not found."))).toMatchObject({
      data: { host },
      init: { status: 404 },
    });
  });

  it.each([
    ["an unreachable API", new ApiUnavailableError(new TypeError("fetch failed"))],
    ["a 502 from the proxy", new ApiError(502, "Bad Gateway")],
    ["a 503 from the API", new ApiError(503, "Service Unavailable")],
    ["a 504 from the proxy", new ApiError(504, "Gateway Timeout")],
  ])("answers 503 for %s", (_, error) => {
    expect(routeError(error)).toMatchObject({ init: { status: 503 } });
  });

  it.each([
    new ApiError(500, "Server Error"),
    new ApiError(200, "The API returned an empty response."),
    new Error("boom"),
  ])("passes other failures through unchanged: %s", (error) => {
    const result = storeLoadError(error, host);

    expect(result).toBe(error);
    expect(isRouteErrorResponse(result)).toBe(false);
  });
});
