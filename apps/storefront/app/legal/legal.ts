import type { Schemas } from "@multitenant/api-client";

export type LegalType = Schemas["LegalDocumentType"];
export type LegalSummary = Schemas["LegalDocumentSummaryResource"];
export type LegalPage = Schemas["LegalPageResource"];

export interface LegalLink {
  type: LegalType;
  to: string;
  label: string;
}

export interface LegalDocumentLink extends LegalLink {
  id: number;
}

export const LEGAL_PATHS: Record<LegalType, string> = {
  terms: "/regulamin",
  privacy: "/polityka-prywatnosci",
  cookies: "/polityka-cookies",
  returns: "/zwroty-i-reklamacje",
  shipping: "/dostawa-i-platnosci",
  contact: "/kontakt",
};

const types = Object.keys(LEGAL_PATHS) as LegalType[];

export function legalTypeOfPath(pathname: string): LegalType | null {
  const path = pathname.replace(/\/+$/, "");

  return types.find((type) => LEGAL_PATHS[type] === path) ?? null;
}

function inOrder<T extends Pick<LegalSummary, "type">>(documents: readonly T[]): T[] {
  return types.flatMap((type) => {
    const document = documents.find((item) => item.type === type);

    return document === undefined ? [] : [document];
  });
}

function linkTo({ type, title }: Pick<LegalSummary, "type" | "title">): LegalLink {
  return { type, to: LEGAL_PATHS[type], label: title };
}

export function legalLinks(
  documents: readonly Pick<LegalSummary, "type" | "title">[],
): LegalLink[] {
  return inOrder(documents).map(linkTo);
}

export function legalDocumentLinks(
  documents: readonly Pick<LegalSummary, "id" | "type" | "title">[],
): LegalDocumentLink[] {
  return inOrder(documents).map((document) => ({ id: document.id, ...linkTo(document) }));
}

export function acceptanceLinks<T extends LegalLink>(
  links: readonly T[],
): {
  terms: T | null;
  privacy: T | null;
} {
  return {
    terms: links.find((link) => link.type === "terms") ?? null,
    privacy: links.find((link) => link.type === "privacy") ?? null,
  };
}

export function requiresAcceptance(links: readonly LegalLink[]): boolean {
  const { terms, privacy } = acceptanceLinks(links);

  return terms !== null || privacy !== null;
}

export function formatEffectiveDate(date: string, locale = "pl-PL"): string {
  const parsed = new Date(`${date}T12:00:00Z`);

  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Warsaw" }).format(
        parsed,
      );
}
