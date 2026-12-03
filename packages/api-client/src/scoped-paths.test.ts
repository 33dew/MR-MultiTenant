import { describe, expectTypeOf, it } from "vitest";

import type { ScopedPaths } from "./scoped-paths";

interface Paths {
  "/items": {
    get: {
      parameters: {
        query?: { page?: number };
        header: { "X-Store-Domain": string; "X-Request-Id": string };
      };
    };
    post?: never;
  };
  "/health": {
    get: { parameters: { query?: never; header?: never } };
  };
}

type Scoped = ScopedPaths<Paths, "X-Store-Domain">;
type ItemsHeader = Scoped["/items"]["get"]["parameters"]["header"];

describe("ScopedPaths", () => {
  it("removes the scope header and keeps the others required", () => {
    expectTypeOf<ItemsHeader>().toEqualTypeOf<{ "X-Request-Id": string }>();
  });

  it("leaves paths untouched without a scope", () => {
    expectTypeOf<ScopedPaths<Paths, never>>().toEqualTypeOf<Paths>();
  });

  it("leaves operations without headers untouched", () => {
    expectTypeOf<Scoped["/health"]["get"]["parameters"]>().toEqualTypeOf<{
      query?: never;
      header?: never;
    }>();
  });
});
