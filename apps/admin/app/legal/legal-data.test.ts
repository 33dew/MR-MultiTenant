import { describe, expect, it } from "vitest";

import {
  earliestEffectiveDate,
  isLegalType,
  legalEditorHref,
  legalState,
  parseLegalForm,
  warsawToday,
} from "./legal-data";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }

  return data;
}

function version(overrides: { version?: number; effective_from?: string; is_template?: boolean }) {
  return {
    id: 1,
    type: "terms" as const,
    title: "Regulamin",
    version: 1,
    effective_from: "2026-01-01",
    is_template: false,
    created_at: null,
    ...overrides,
  };
}

describe("parseLegalForm", () => {
  it("trims the fields and normalises line endings", () => {
    expect(
      parseLegalForm(
        form({
          title: " Regulamin ",
          body: "## § 1\r\n\r\nTreść\r\n",
          effective_from: "2026-12-20",
          version: "3",
        }),
        "2026-12-05",
      ),
    ).toEqual({
      ok: true,
      draft: {
        title: "Regulamin",
        body: "## § 1\n\nTreść",
        effectiveFrom: "2026-12-20",
        version: 3,
      },
    });
  });

  it("rejects an empty document and a date before the earliest allowed one", () => {
    expect(
      parseLegalForm(
        form({ title: "", body: " ", effective_from: "2026-12-04", version: "0" }),
        "2026-12-05",
      ),
    ).toEqual({
      ok: false,
      errors: {
        title: "Podaj tytuł dokumentu.",
        body: "Wpisz treść dokumentu.",
        effective_from: "Nowa wersja może obowiązywać najwcześniej od 05.12.2026.",
      },
    });
  });

  it("rejects a date that does not exist", () => {
    const result = parseLegalForm(
      form({ title: "A", body: "B", effective_from: "2026-02-30", version: "1" }),
      "2026-01-01",
    );

    expect(!result.ok && result.errors.effective_from).toBe("Podaj datę wejścia w życie.");
  });
});

describe("legal dates", () => {
  it("uses the Warsaw calendar day", () => {
    expect(warsawToday(new Date("2026-12-05T23:30:00Z"))).toBe("2026-12-06");
    expect(warsawToday(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
  });

  it("does not let a new version start before the one already announced", () => {
    expect(earliestEffectiveDate(null, "2026-12-05")).toBe("2026-12-05");
    expect(earliestEffectiveDate(version({ effective_from: "2026-01-01" }), "2026-12-05")).toBe(
      "2026-12-05",
    );
    expect(earliestEffectiveDate(version({ effective_from: "2026-12-20" }), "2026-12-05")).toBe(
      "2026-12-20",
    );
  });
});

describe("legal helpers", () => {
  it("recognises the document types", () => {
    expect(isLegalType("privacy")).toBe(true);
    expect(isLegalType("regulamin")).toBe(false);
  });

  it("links to the editor and to an old version", () => {
    expect(legalEditorHref(2, "terms")).toBe("/legal/2/terms");
    expect(legalEditorHref(2, "terms", 4)).toBe("/legal/2/terms?wersja=4");
  });

  it("tells a missing document, a template and a filled in one apart", () => {
    expect(legalState({ current: null, upcoming: null })).toBe("missing");
    expect(legalState({ current: version({ is_template: true }), upcoming: null })).toBe(
      "template",
    );
    expect(
      legalState({ current: version({ is_template: true }), upcoming: version({ version: 2 }) }),
    ).toBe("current");
  });
});
