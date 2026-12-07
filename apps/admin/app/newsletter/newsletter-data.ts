import type { Schemas } from "@multitenant/api-client";
import type { BadgeMark, BadgeTone } from "@multitenant/ui";

export type NewsletterStatus = Schemas["NewsletterStatus"];
export type NewsletterSource = Schemas["NewsletterSource"];
export type NewsletterSubscriber =
  Schemas["App.Http.Resources.Admin.NewsletterSubscriptionResource"];

export const NEWSLETTER_STATUSES: readonly NewsletterStatus[] = [
  "confirmed",
  "pending",
  "unsubscribed",
];

export const newsletterStatuses: Record<
  NewsletterStatus,
  { label: string; tone: BadgeTone; mark: BadgeMark }
> = {
  confirmed: { label: "Potwierdzony", tone: "success", mark: "dot" },
  pending: { label: "Czeka na potwierdzenie", tone: "warning", mark: "half" },
  unsubscribed: { label: "Wypisany", tone: "neutral", mark: "hollow" },
};

export const newsletterSources: Record<NewsletterSource, string> = {
  form: "Formularz",
  checkout: "Zamówienie",
  registration: "Rejestracja",
};

export interface NewsletterFilters {
  search: string;
  status: NewsletterStatus | null;
  page: number;
}

export function isNewsletterStatus(value: unknown): value is NewsletterStatus {
  return typeof value === "string" && NEWSLETTER_STATUSES.some((status) => status === value);
}

export function parseNewsletterFilters(params: URLSearchParams): NewsletterFilters {
  const status = params.get("status");
  const page = params.get("page") ?? "";

  return {
    search: (params.get("q") ?? "").trim().slice(0, 100),
    status: isNewsletterStatus(status) ? status : null,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

export function newsletterExportHref(
  storeId: number,
  { search, status }: NewsletterFilters,
): string {
  const params = new URLSearchParams();

  if (status !== null) {
    params.set("status", status);
  }

  if (search !== "") {
    params.set("q", search);
  }

  const query = params.toString();

  const path = `/newsletter/${storeId}/export`;

  return query === "" ? path : `${path}?${query}`;
}
