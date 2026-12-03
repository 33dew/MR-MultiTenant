import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import { loginFailure, parseLogin, parseRegistration, registrationFailure } from "./auth-forms";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }

  return data;
}

describe("parseLogin", () => {
  it("normalises the e-mail and keeps the password as typed", () => {
    expect(parseLogin(form({ email: " Jan@Example.COM ", password: " tajne " }))).toEqual({
      ok: true,
      payload: { email: "jan@example.com", password: " tajne " },
    });
  });

  it("reports empty fields in Polish without echoing the password", () => {
    const result = parseLogin(form({ email: "", password: "" }));

    expect(result).toEqual({
      ok: false,
      failure: {
        message: "Popraw zaznaczone pola i spróbuj ponownie.",
        errors: { email: "Podaj adres e-mail.", password: "Podaj hasło." },
        values: { email: "" },
      },
    });
  });
});

describe("parseRegistration", () => {
  const valid = {
    first_name: " Anna ",
    last_name: "Nowak",
    email: "anna@example.com",
    password: "dobre-haslo-1",
  };

  it("builds the payload", () => {
    expect(parseRegistration(form(valid))).toEqual({
      ok: true,
      payload: {
        first_name: "Anna",
        last_name: "Nowak",
        email: "anna@example.com",
        password: "dobre-haslo-1",
      },
    });
  });

  it("checks every field before calling the API", () => {
    const result = parseRegistration(
      form({ first_name: "", last_name: "x".repeat(101), email: "anna@", password: "krótkie" }),
    );

    expect(result.ok).toBe(false);
    expect(result.ok ? null : result.failure.errors).toEqual({
      first_name: "Podaj imię.",
      last_name: "Nazwisko może mieć najwyżej 100 znaków.",
      email: "Podaj poprawny adres e-mail.",
      password: "Hasło musi mieć co najmniej 8 znaków.",
    });
  });

  it("counts the password limit in bytes like bcrypt", () => {
    const result = parseRegistration(form({ ...valid, password: "ż".repeat(40) }));

    expect(result.ok ? null : result.failure.errors.password).toBe("Hasło jest za długie.");
  });
});

describe("loginFailure", () => {
  const values = { email: "anna@example.com" };

  it("does not reveal which credential was wrong", () => {
    expect(loginFailure(new ApiError(422, "These credentials do not match."), values)).toEqual({
      message: "Nieprawidłowy e-mail lub hasło.",
      errors: {},
      values,
    });
  });

  it("explains throttling with the wait time", () => {
    expect(loginFailure(new ApiError(429, "Too Many Attempts.", {}, 45), values)?.message).toBe(
      "Zbyt wiele prób. Spróbuj ponownie za 45 s.",
    );
  });

  it("leaves other errors to the caller", () => {
    expect(loginFailure(new ApiError(500, "Server Error"), values)).toBeNull();
  });
});

describe("registrationFailure", () => {
  const values = { first_name: "Anna", last_name: "Nowak", email: "anna@example.com" };

  it("translates a taken e-mail", () => {
    const error = new ApiError(422, "The email has already been taken.", {
      email: ["The email has already been taken."],
    });

    expect(registrationFailure(error, values)).toEqual({
      message: "Konto z tym adresem e-mail już istnieje. Zaloguj się albo użyj innego adresu.",
      errors: {
        email: "Konto z tym adresem e-mail już istnieje. Zaloguj się albo użyj innego adresu.",
      },
      values,
    });
  });

  it("translates password rules from the API", () => {
    const weak = new ApiError(422, "Invalid", {
      password: [
        "The password field must contain at least one uppercase and one lowercase letter.",
      ],
    });
    const leaked = new ApiError(422, "Invalid", {
      password: [
        "The given password has appeared in a data leak. Please choose a different password.",
      ],
    });

    expect(registrationFailure(weak, values)?.errors.password).toMatch(
      /^Hasło nie spełnia wymagań/,
    );
    expect(registrationFailure(leaked, values)?.errors.password).toBe(
      "To hasło pojawiło się w wycieku danych. Wybierz inne.",
    );
  });

  it("explains throttling", () => {
    expect(registrationFailure(new ApiError(429, "Too Many", {}, 3600), values)?.message).toBe(
      "Zbyt wiele prób. Spróbuj ponownie za 60 min.",
    );
  });

  it("leaves other errors to the caller", () => {
    expect(registrationFailure(new ApiError(503, "Down"), values)).toBeNull();
  });
});
