import type { Schemas } from "@multitenant/api-client";

export type ProductSummary = Schemas["ProductSummaryResource"];
export type Product = Schemas["ProductResource"];
export type ProductAvailability = Schemas["ProductAvailability"];
export type ProductImage = Schemas["ProductImageResource"];

export function productHref(product: Pick<ProductSummary, "slug">): string {
  return `/p/${encodeURIComponent(product.slug)}`;
}

export function sortedImages<Image extends Pick<ProductImage, "id" | "position" | "url">>(
  images: readonly Image[] | undefined,
): Array<Image & { url: string }> {
  return [...(images ?? [])]
    .filter((image): image is Image & { url: string } => image.url !== null)
    .sort((a, b) => a.position - b.position || a.id - b.id);
}

export function excerpt(text: string | null | undefined, maxLength = 160): string | null {
  const normalized = text?.replace(/\s+/g, " ").trim() ?? "";

  if (normalized === "") {
    return null;
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  const cut = normalized.slice(0, maxLength - 1);
  const wordBoundary = cut.lastIndexOf(" ");

  return `${(wordBoundary > maxLength / 2 ? cut.slice(0, wordBoundary) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

const workingDayForms: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "dzień roboczy",
  few: "dni robocze",
  many: "dni roboczych",
};

const polishPlurals = new Intl.PluralRules("pl");

export function workingDays(days: number): string {
  return `${days} ${workingDayForms[polishPlurals.select(days)] ?? "dnia roboczego"}`;
}

export function availabilityHeadline(
  product: Pick<Product, "availability" | "lead_time_days">,
): string | null {
  if (product.availability !== "made_to_order" || product.lead_time_days === null) {
    return null;
  }

  return `Na zamówienie — wyślemy w ${workingDays(product.lead_time_days)}`;
}

export function availabilityNote(
  product: Pick<Product, "availability" | "lead_time_days" | "stock_quantity">,
  lowStock: boolean,
): string {
  if (product.availability === "made_to_order") {
    return product.lead_time_days === null
      ? "Drukujemy po opłaceniu zamówienia. Czas liczymy od zaksięgowania płatności."
      : `Drukujemy po zamówieniu, wysyłka w ${workingDays(product.lead_time_days)} od zaksięgowania płatności.`;
  }

  if (product.availability === "out_of_stock") {
    return "Chwilowo niedostępny.";
  }

  return lowStock
    ? "Ostatnie sztuki w magazynie. Wysyłamy z magazynu."
    : "Jest w magazynie, wysyłamy od ręki.";
}
