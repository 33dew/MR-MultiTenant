import { describe, expect, it } from "vitest";

import {
  acceptanceLinks,
  formatEffectiveDate,
  legalDocumentLinks,
  legalLinks,
  legalTypeOfPath,
  requiresAcceptance,
} from "./legal";

describe("legal links", () => {
  it("lists the documents of the store in a fixed order with their paths", () => {
    expect(
      legalLinks([
        { type: "contact", title: "Kontakt" },
        { type: "terms", title: "Regulamin sklepu" },
      ]),
    ).toEqual([
      { type: "terms", to: "/regulamin", label: "Regulamin sklepu" },
      { type: "contact", to: "/kontakt", label: "Kontakt" },
    ]);
  });

  it("keeps the version of each document for the acceptance", () => {
    expect(
      legalDocumentLinks([
        { id: 4, type: "contact", title: "Kontakt" },
        { id: 7, type: "terms", title: "Regulamin sklepu" },
      ]),
    ).toEqual([
      { id: 7, type: "terms", to: "/regulamin", label: "Regulamin sklepu" },
      { id: 4, type: "contact", to: "/kontakt", label: "Kontakt" },
    ]);
  });

  it("finds the document type of a path", () => {
    expect(legalTypeOfPath("/polityka-prywatnosci")).toBe("privacy");
    expect(legalTypeOfPath("/regulamin/")).toBe("terms");
    expect(legalTypeOfPath("/konto")).toBeNull();
  });

  it("asks for acceptance only when the store has terms or a privacy policy", () => {
    const contact = legalDocumentLinks([{ id: 1, type: "contact", title: "Kontakt" }]);
    const privacy = legalDocumentLinks([{ id: 2, type: "privacy", title: "Polityka prywatności" }]);

    expect(requiresAcceptance(contact)).toBe(false);
    expect(requiresAcceptance(privacy)).toBe(true);
    expect(acceptanceLinks(privacy)).toEqual({
      terms: null,
      privacy: {
        id: 2,
        type: "privacy",
        to: "/polityka-prywatnosci",
        label: "Polityka prywatności",
      },
    });
  });

  it("formats the effective date in Polish", () => {
    expect(formatEffectiveDate("2026-12-20")).toBe("20 grudnia 2026");
    expect(formatEffectiveDate("nie-data")).toBe("nie-data");
  });
});
