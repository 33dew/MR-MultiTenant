import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import { addressLines } from "~/checkout/address";

import { addressFailure, parseAddressForm } from "./address-form";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }

  return data;
}

const values = {
  full_name: "Jan Kowalski",
  street: "Polna 2",
  city: "Gdańsk",
  postal_code: "80-001",
  country_code: "pl",
};

describe("parseAddressForm", () => {
  it("normalises the country and reads the default flag", () => {
    expect(parseAddressForm(form({ ...values, is_default: "on" }))).toEqual({
      ok: true,
      payload: { ...values, country_code: "PL", is_default: true },
    });
  });

  it("accepts foreign postal codes without the Polish format", () => {
    expect(parseAddressForm(form({ ...values, country_code: "DE", postal_code: "10115" })).ok).toBe(
      true,
    );
  });

  it("reports every missing field", () => {
    const result = parseAddressForm(form({}));

    expect(!result.ok && Object.keys(result.failure.errors)).toEqual([
      "full_name",
      "street",
      "city",
      "postal_code",
    ]);
  });
});

describe("addressFailure", () => {
  it("maps API errors and the default address rule", () => {
    const error = new ApiError(422, "Invalid", {
      city: ["Pole miejscowość jest za długie."],
      is_default: ["Wskaż inny adres domyślny zamiast odznaczać ten."],
    });

    expect(addressFailure(error, { ...values, country_code: "PL" })).toEqual({
      message: "Wskaż inny adres domyślny zamiast odznaczać ten.",
      errors: { city: "Pole miejscowość jest za długie." },
      values: { ...values, country_code: "PL" },
    });
    expect(addressFailure(new ApiError(500, "Server Error"), { ...values })).toBeNull();
  });
});

describe("addressLines", () => {
  it("formats an address for display with the country name", () => {
    expect(addressLines({ ...values, country_code: "PL", phone: "+48 600 100 200" })).toEqual([
      "Jan Kowalski",
      "Polna 2",
      "80-001 Gdańsk",
      "Polska",
      "tel. +48 600 100 200",
    ]);
  });
});
