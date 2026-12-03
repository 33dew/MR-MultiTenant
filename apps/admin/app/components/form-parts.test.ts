import { describe, expect, it } from "vitest";

import { confirmationRequested } from "./form-parts";

const conflict = (intent: string, values: Record<string, string[]>) => ({
  status: 409,
  message: "Potwierdź usunięcie zdjęcia.",
  errors: {},
  intent,
  values,
});

describe("confirmationRequested", () => {
  it("opens the confirmation the server asked for", () => {
    expect(
      confirmationRequested(conflict("delete-image", { image_id: ["7"] }), "delete-image", {
        image_id: "7",
      }),
    ).toBe(true);
  });

  it("keeps the other confirmations of the same intent closed", () => {
    expect(
      confirmationRequested(conflict("delete-image", { image_id: ["7"] }), "delete-image", {
        image_id: "8",
      }),
    ).toBe(false);
  });

  it("ignores other intents, validation failures and missing action data", () => {
    expect(confirmationRequested(conflict("delete", {}), "status", {})).toBe(false);
    expect(confirmationRequested({ ...conflict("status", {}), status: 422 }, "status", {})).toBe(
      false,
    );
    expect(confirmationRequested(undefined, "status", {})).toBe(false);
  });
});
