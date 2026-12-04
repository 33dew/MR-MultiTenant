import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import {
  CART_CHANGED,
  CART_CHANGED_SINCE_OPENED,
  checkoutFailure,
  checkoutRequest,
  errorSummary,
  NEW_ADDRESS,
  parseCheckout,
  readCheckoutValues,
} from "./checkout-form";

const CART_ID = "9b2f7d0e-3c4a-4e1b-8f5d-6a7b8c9d0e1f";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }

  return data;
}

const address = {
  full_name: " Anna Nowak ",
  street: "Kwiatowa 1",
  city: "Kraków",
  postal_code: "30-001",
  country_code: "PL",
};

const guest = { accountEmail: null, savedAddressIds: [] };
const customer = { accountEmail: "jan@example.com", savedAddressIds: [7, 8] };

describe("parseCheckout for a guest", () => {
  it("builds the request with the e-mail and the shipping address", () => {
    const result = parseCheckout(form({ ...address, email: "Anna@Example.com", phone: "" }), guest);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(checkoutRequest({ id: CART_ID, version: 3 }, result.checkout)).toEqual({
        cart_id: CART_ID,
        cart_version: 3,
        email: "anna@example.com",
        shipping_address: { ...address, full_name: "Anna Nowak", phone: null },
      });
    }
  });

  it("reports missing fields, a bad postal code and a bad phone in Polish", () => {
    const result = parseCheckout(
      form({ ...address, email: "", street: "", postal_code: "30001", phone: "abc" }),
      guest,
    );

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.failure.errors).toEqual({
        email: "Podaj adres e-mail.",
        street: "Podaj ulicę i numer.",
        postal_code: "Podaj kod pocztowy w formacie 00-000.",
        phone: "Podaj poprawny numer telefonu, np. +48 600 100 200.",
      });
      expect(result.failure.values.postal_code).toBe("30001");
    }
  });

  it("does not let a guest save an address", () => {
    const result = parseCheckout(form({ ...address, email: "a@b.pl", save_address: "on" }), guest);

    expect(
      result.ok && result.checkout.choice.kind === "address" && result.checkout.choice.save,
    ).toBe(false);
  });
});

describe("parseCheckout for a signed in customer", () => {
  it("uses a saved address and the account e-mail", () => {
    const result = parseCheckout(form({ address_id: "8", email: "inny@example.com" }), customer);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(checkoutRequest({ id: CART_ID, version: null }, result.checkout)).toEqual({
        cart_id: CART_ID,
        cart_version: null,
        email: "jan@example.com",
        address_id: 8,
      });
    }
  });

  it("rejects an address that is not on the account", () => {
    const result = parseCheckout(form({ address_id: "99" }), customer);

    expect(!result.ok && result.failure.errors.address_id).toBe("Wybierz adres dostawy.");
  });

  it("takes a new address and remembers whether to save it", () => {
    const result = parseCheckout(
      form({ ...address, address_id: NEW_ADDRESS, save_address: "on" }),
      customer,
    );

    expect(result.ok && result.checkout.choice).toEqual({
      kind: "address",
      address: { ...address, full_name: "Anna Nowak" },
      phone: null,
      save: true,
    });
  });
});

describe("checkoutFailure", () => {
  const values = readCheckoutValues(form({ ...address, email: "a@b.pl" }));

  it("maps nested address errors onto the fields", () => {
    const error = new ApiError(422, "Invalid", {
      "shipping_address.city": ["Pole miejscowość jest wymagane."],
      email: ["Pole e-mail musi być poprawnym adresem."],
    });

    expect(checkoutFailure(error, values)).toMatchObject({
      cartChanged: false,
      errors: {
        city: "Pole miejscowość jest wymagane.",
        email: "Pole e-mail musi być poprawnym adresem.",
      },
    });
  });

  it("sends the customer back to the cart when its lines changed", () => {
    const error = new ApiError(422, "Invalid", { "items.12": ["insufficient_stock"] });

    expect(checkoutFailure(error, values)).toMatchObject({
      cartChanged: true,
      message: CART_CHANGED,
      errors: {},
    });
  });

  it("explains throttling and conflicts, and leaves other errors to the caller", () => {
    expect(checkoutFailure(new ApiError(429, "Too Many", {}, 30), values)?.message).toContain("30");
    expect(
      checkoutFailure(new ApiError(409, "To zamówienie złożono z innym adresem e-mail."), values)
        ?.message,
    ).toBe("To zamówienie złożono z innym adresem e-mail.");
    expect(checkoutFailure(new ApiError(500, "Server Error"), values)).toBeNull();
  });

  it("recognises a changed cart by the conflict reason, not by the message", () => {
    expect(
      checkoutFailure(new ApiError(409, "Dowolny komunikat", {}, null, "cart_changed"), values),
    ).toMatchObject({ cartChanged: true, message: CART_CHANGED_SINCE_OPENED, errors: {} });
  });
});

describe("errorSummary", () => {
  it("lists invalid fields in form order with links to them", () => {
    expect(errorSummary({ postal_code: "Kod ma format 00-000.", email: "Podaj e-mail." })).toEqual([
      { field: "email", label: "E-mail", href: "#checkout-email" },
      { field: "postal_code", label: "Kod pocztowy", href: "#checkout-postal_code" },
    ]);
  });

  it("is empty without errors", () => {
    expect(errorSummary({})).toEqual([]);
  });
});
