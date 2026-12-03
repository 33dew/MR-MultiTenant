import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import { loginFailure, parseLogin } from "./login";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
}

describe("parseLogin", () => {
  it("accepts a trimmed e-mail and keeps the password as typed", () => {
    expect(parseLogin(form({ email: " admin@example.com ", password: " secret " }))).toEqual({
      ok: true,
      email: "admin@example.com",
      password: " secret ",
    });
  });

  it("reports missing fields in Polish", () => {
    expect(parseLogin(form({ email: "nope", password: "" }))).toEqual({
      ok: false,
      failure: {
        message: "Popraw zaznaczone pola.",
        email: "nope",
        errors: { email: "Podaj poprawny adres e-mail.", password: "Podaj hasło." },
      },
    });
  });
});

describe("loginFailure", () => {
  it("hides which credential was wrong", () => {
    const error = new ApiError(422, "These credentials do not match.", { email: ["x"] });

    expect(loginFailure(error, "a@b.c")).toEqual({
      message: "Nieprawidłowy e-mail lub hasło.",
      email: "a@b.c",
      errors: {},
    });
  });

  it("tells how long to wait after throttling", () => {
    expect(loginFailure(new ApiError(429, "Too many", {}, 42), "a@b.c")?.message).toBe(
      "Zbyt wiele prób logowania. Spróbuj ponownie za 42 s.",
    );
    expect(loginFailure(new ApiError(429, "Too many", {}, 61), "a@b.c")?.message).toBe(
      "Zbyt wiele prób logowania. Spróbuj ponownie za 2 min.",
    );
    expect(loginFailure(new ApiError(429, "Too many"), "a@b.c")?.message).toBe(
      "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę.",
    );
  });

  it("leaves other errors to the caller", () => {
    expect(loginFailure(new ApiError(500, "Boom"), "a@b.c")).toBeNull();
  });
});
