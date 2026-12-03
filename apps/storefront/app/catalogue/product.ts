import type { Schemas } from "@multitenant/api-client";
import type { BadgeTone } from "@multitenant/ui";

export type ProductSummary = Schemas["ProductSummaryResource"];
export type Product = Schemas["ProductResource"];
export type ProductAvailability = Schemas["ProductAvailability"];
export type ProductImage = Schemas["ProductImageResource"];

export const availability: Record<ProductAvailability, { label: string; tone: BadgeTone }> = {
  in_stock: { label: "Dostępny", tone: "success" },
  out_of_stock: { label: "Niedostępny", tone: "neutral" },
  made_to_order: { label: "Na zamówienie", tone: "info" },
};

export function productHref(product: Pick<ProductSummary, "slug">): string {
  return `/p/${encodeURIComponent(product.slug)}`;
}

export function sortedImages(images: readonly ProductImage[] | undefined): ProductImage[] {
  return [...(images ?? [])].sort((a, b) => a.position - b.position || a.id - b.id);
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
