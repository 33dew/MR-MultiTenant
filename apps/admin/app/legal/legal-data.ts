import type { Schemas } from "@multitenant/api-client";

import type { FieldErrors } from "~/lib/form-errors";

export type LegalType = Schemas["LegalDocumentType"];
export type LegalStatus = Schemas["LegalDocumentStatusResource"];
export type LegalHistory = Schemas["LegalDocumentHistoryResource"];
export type LegalDocument = Schemas["App.Http.Resources.Admin.LegalDocumentResource"];
export type LegalVersion = Schemas["LegalDocumentSummaryResource"];

export const LEGAL_TYPES: readonly LegalType[] = [
  "terms",
  "privacy",
  "cookies",
  "returns",
  "shipping",
  "contact",
];

export const LEGAL_STOREFRONT_PATHS: Record<LegalType, string> = {
  terms: "/regulamin",
  privacy: "/polityka-prywatnosci",
  cookies: "/polityka-cookies",
  returns: "/zwroty-i-reklamacje",
  shipping: "/dostawa-i-platnosci",
  contact: "/kontakt",
};

export const LEGAL_TITLE_MAX = 160;
export const LEGAL_BODY_MAX = 100_000;

export interface LegalDraft {
  title: string;
  body: string;
  effectiveFrom: string;
  version: number;
}

export function isLegalType(value: unknown): value is LegalType {
  return typeof value === "string" && (LEGAL_TYPES as readonly string[]).includes(value);
}

export function legalEditorHref(storeId: number, type: LegalType, version?: number): string {
  const path = `/legal/${storeId}/${type}`;

  return version === undefined ? path : `${path}?wersja=${version}`;
}

export function warsawToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function earliestEffectiveDate(
  latest: Pick<LegalVersion, "effective_from"> | null,
  today: string,
): string {
  return latest !== null && latest.effective_from > today ? latest.effective_from : today;
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value : "";
}

export function parseLegalForm(
  form: FormData,
  earliest: string,
): { ok: true; draft: LegalDraft } | { ok: false; errors: FieldErrors } {
  const title = text(form, "title").trim();
  const body = text(form, "body").replace(/\r\n/g, "\n").trim();
  const effectiveFrom = text(form, "effective_from");
  const version = Number(text(form, "version"));
  const errors: FieldErrors = {};

  if (title === "") {
    errors.title = "Podaj tytuł dokumentu.";
  } else if (title.length > LEGAL_TITLE_MAX) {
    errors.title = `Tytuł może mieć najwyżej ${LEGAL_TITLE_MAX} znaków.`;
  }

  if (body === "") {
    errors.body = "Wpisz treść dokumentu.";
  } else if (body.length > LEGAL_BODY_MAX) {
    errors.body = "Treść jest za długa.";
  }

  if (!isDate(effectiveFrom)) {
    errors.effective_from = "Podaj datę wejścia w życie.";
  } else if (effectiveFrom < earliest) {
    errors.effective_from = `Nowa wersja może obowiązywać najwcześniej od ${earliest.split("-").reverse().join(".")}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    draft: {
      title,
      body,
      effectiveFrom,
      version: Number.isSafeInteger(version) && version >= 0 ? version : 0,
    },
  };
}

export type LegalState = "missing" | "template" | "current";

export function legalState(status: Pick<LegalStatus, "current" | "upcoming">): LegalState {
  const latest = status.upcoming ?? status.current;

  if (latest === null) {
    return "missing";
  }

  return latest.is_template ? "template" : "current";
}
