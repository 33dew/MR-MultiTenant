import { ApiError, ApiUnavailableError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import {
  conflict,
  errorsUnder,
  failureFor,
  fieldErrors,
  invalidForm,
  toFormFailure,
  undismissedFailure,
} from "./form-errors";

describe("fieldErrors", () => {
  it("keeps the first message of each field", () => {
    expect(
      fieldErrors({
        name: ["The name field is required.", "Second"],
        "domains.0.host": ["The host is invalid."],
        empty: [],
      }),
    ).toEqual({ name: "The name field is required.", "domains.0.host": "The host is invalid." });
  });
});

describe("errorsUnder", () => {
  const errors = {
    stores: "Bad stores.",
    "stores.0.position": "Bad position.",
    storesNote: "Unrelated.",
    name: "Bad name.",
  };

  it("collects a field and its nested fields", () => {
    expect(errorsUnder(errors, "stores")).toEqual(["Bad stores.", "Bad position."]);
  });

  it("skips fields shown elsewhere", () => {
    expect(errorsUnder(errors, "stores", /^stores\.\d+\.position$/)).toEqual(["Bad stores."]);
  });

  it("handles missing errors", () => {
    expect(errorsUnder(undefined, "stores")).toEqual([]);
  });
});

describe("toFormFailure", () => {
  it("turns a validation error into field errors", () => {
    const error = new ApiError(422, "The slug field is required.", { slug: ["Required."] });

    expect(toFormFailure(error)).toEqual({
      status: 422,
      message: "Popraw zaznaczone pola i spróbuj ponownie.",
      errors: { slug: "Required." },
    });
  });

  it("shows the API message of a conflict, which is already in Polish", () => {
    expect(toFormFailure(new ApiError(409, "Nie można usunąć sklepu głównego."))).toMatchObject({
      message: "Nie można usunąć sklepu głównego.",
    });
  });

  it.each([
    new ApiError(404, "Not found."),
    new ApiError(500, "Server error."),
    new ApiUnavailableError(new TypeError("fetch failed")),
    new Error("boom"),
  ])("leaves other failures to the error boundary: %s", (error) => {
    expect(toFormFailure(error)).toBeNull();
  });
});

describe("invalidForm", () => {
  it("builds a client-side validation failure", () => {
    expect(invalidForm({ price: "Podaj cenę." })).toEqual({
      status: 422,
      message: "Popraw zaznaczone pola i spróbuj ponownie.",
      errors: { price: "Podaj cenę." },
    });
  });
});

function formOf(entries: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(entries)) {
    data.set(name, value);
  }

  return data;
}

describe("failureFor", () => {
  it("keeps a failure for the form that sent it", () => {
    const failure = invalidForm({ name: "Wymagane." }, formOf({ intent: "save", name: "" }));

    expect(failureFor(failure, "save")).toBe(failure);
    expect(failureFor(failure, "delete")).toBeUndefined();
  });

  it("treats a failure without an intent as the main form", () => {
    expect(failureFor(conflict("Konflikt."), "save")?.message).toBe("Konflikt.");
  });

  it("does not replay a delete failure into the edit form", () => {
    const failure = conflict("Nie można usunąć.", formOf({ intent: "delete", confirmed: "yes" }));

    expect(failure.intent).toBe("delete");
    expect(failureFor(failure, "save")).toBeUndefined();
    expect(failureFor(failure, "delete", "delete-image")).toBe(failure);
  });
});

describe("undismissedFailure", () => {
  it("hides only the failure that was on screen when the form was reset", () => {
    const dismissed = invalidForm({ name: "Podaj nazwę." });
    const later = invalidForm({ slug: "Slug jest zajęty." });

    expect(undismissedFailure(dismissed, dismissed)).toBeUndefined();
    expect(undismissedFailure(later, dismissed)).toBe(later);
    expect(undismissedFailure(later, undefined)).toBe(later);
    expect(undismissedFailure(undefined, dismissed)).toBeUndefined();
  });
});
