import type { Schemas } from "@multitenant/api-client";
import { isStorePreset } from "@multitenant/ui";

import { isCurrency, isProductStatus } from "./admin-data";
import type { FieldErrors } from "./form-errors";

type StorePayload = Schemas["CreateStoreRequest"];
type ProductPayload = Schemas["CreateProductRequest"];
type CategoryPayload = Schemas["CreateCategoryRequest"];
type StoreSeoPayload = Schemas["UpdateStoreSeoRequest"];
type ProductSpec = NonNullable<ProductPayload["specs"]>[number];
type ProductQuestion = NonNullable<ProductPayload["faq"]>[number];

export type Parsed<T> = { ok: true; payload: T } | { ok: false; errors: FieldErrors };

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value.trim() : "";
}

function optionalText(form: FormData, name: string): string | undefined {
  const value = text(form, name);

  return value === "" ? undefined : value;
}

function nullableText(form: FormData, name: string): string | null {
  return optionalText(form, name) ?? null;
}

function texts(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => (typeof value === "string" ? value.trim() : ""));
}

function checked(form: FormData, name: string): boolean {
  return form.get(name) === "on";
}

export const MAX_POSITION = 1_000_000;
export const MAX_STOCK = 1_000_000;
export const MAX_LEAD_TIME_DAYS = 365;
export const MAX_SPECS = 30;
export const MAX_QUESTIONS = 20;
export const MAX_SOCIAL_LINKS = 10;

function integer(value: string, max = Number.MAX_SAFE_INTEGER): number | null {
  if (!/^\d{1,9}$/.test(value)) {
    return null;
  }

  const number = Number(value);

  return number <= max ? number : null;
}

function position(form: FormData, name: string, errors: FieldErrors, errorKey: string): number {
  const value = text(form, name);

  if (value === "") {
    return 0;
  }

  const parsed = integer(value, MAX_POSITION);

  if (parsed === null) {
    errors[errorKey] = `Pozycja musi być liczbą od 0 do ${MAX_POSITION}.`;
  }

  return parsed ?? 0;
}

function pairs(form: FormData, first: string, second: string): Array<[string, string]> {
  const lefts = texts(form, first);
  const rights = texts(form, second);

  return Array.from({ length: Math.max(lefts.length, rights.length) }, (_, index) => [
    lefts[index] ?? "",
    rights[index] ?? "",
  ]);
}

function filledPairs(
  form: FormData,
  first: string,
  second: string,
  errors: FieldErrors,
  errorKey: string,
  message: string,
  duplicateMessage: string,
): Array<[string, string]> {
  const rows = pairs(form, first, second).filter(([left, right]) => left !== "" || right !== "");
  const keys = rows.map(([left]) => left.toLocaleLowerCase("pl"));

  if (rows.some(([left, right]) => left === "" || right === "")) {
    errors[errorKey] = message;
  } else if (new Set(keys).size !== keys.length) {
    errors[errorKey] = duplicateMessage;
  }

  return rows;
}

function leadTime(form: FormData, errors: FieldErrors): number | null {
  const value = text(form, "lead_time_days");

  if (value === "") {
    return null;
  }

  const days = integer(value, MAX_LEAD_TIME_DAYS);

  if (days === null || days < 1) {
    errors.lead_time_days = `Podaj liczbę dni od 1 do ${MAX_LEAD_TIME_DAYS} albo zostaw puste.`;
  }

  return days;
}

export function parsePrice(value: string): number | null {
  const normalized = value.replace(/[\s ]/g, "").replace(/zł$/i, "").replace(",", ".");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(normalized);

  if (match === null) {
    return null;
  }

  const [, whole = "0", fraction = ""] = match;

  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function formatPriceInput(amount: number): string {
  return `${Math.floor(amount / 100)},${String(amount % 100).padStart(2, "0")}`;
}

export function parseStoreForm(form: FormData): StorePayload {
  const currency = text(form, "currency");
  const preset = text(form, "preset");
  const primaryDomain = text(form, "primary_domain");

  return {
    name: text(form, "name"),
    slug: text(form, "slug"),
    currency: isCurrency(currency) ? currency : undefined,
    locale: optionalText(form, "locale"),
    order_number_prefix: text(form, "order_number_prefix").toUpperCase(),
    is_active: checked(form, "is_active"),
    is_primary: checked(form, "is_primary"),
    theme: {
      accent: nullableText(form, "accent")?.toLowerCase() ?? null,
      accent_dark: nullableText(form, "accent_dark")?.toLowerCase() ?? null,
      preset: isStorePreset(preset) ? preset : undefined,
    },
    domains: texts(form, "domain_host").map((host, index) => ({
      host: host.toLowerCase(),
      is_primary: String(index) === primaryDomain,
    })),
  };
}

export function parseProductForm(form: FormData): Parsed<ProductPayload> {
  const errors: FieldErrors = {};
  const price = parsePrice(text(form, "price"));
  const status = text(form, "status");
  const madeToOrder = text(form, "stock_mode") === "made_to_order";
  const stock = integer(text(form, "stock_quantity"), MAX_STOCK);

  if (price === null) {
    errors.price = "Podaj cenę w złotych, np. 49,99.";
  }

  if (!madeToOrder && stock === null) {
    errors.stock_quantity = `Podaj liczbę sztuk od 0 do ${MAX_STOCK} albo wybierz „na zamówienie”.`;
  }

  const stores = texts(form, "store_ids")
    .map((value) => integer(value))
    .filter((id): id is number => id !== null)
    .map((id) => ({
      id,
      is_visible: checked(form, `store_visible_${id}`),
      position: position(form, `store_position_${id}`, errors, `store_position_${id}`),
    }));

  const categoryIds = texts(form, "category_ids")
    .map((value) => integer(value))
    .filter((id): id is number => id !== null);

  const leadTimeDays = madeToOrder ? leadTime(form, errors) : null;
  const specs = filledPairs(
    form,
    "spec_label",
    "spec_value",
    errors,
    "specs",
    "Uzupełnij nazwę i wartość w każdym wierszu specyfikacji albo wyczyść cały wiersz.",
    "Każda cecha w specyfikacji może wystąpić tylko raz.",
  ).map(([label, value]): ProductSpec => ({ label, value }));
  const faq = filledPairs(
    form,
    "faq_question",
    "faq_answer",
    errors,
    "faq",
    "Każde pytanie potrzebuje odpowiedzi. Wyczyść oba pola, aby usunąć pytanie.",
    "To samo pytanie występuje dwa razy.",
  ).map(([question, answer]): ProductQuestion => ({ question, answer }));

  if (Object.keys(errors).length > 0 || price === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    payload: {
      name: text(form, "name"),
      slug: optionalText(form, "slug"),
      sku: text(form, "sku"),
      description: nullableText(form, "description"),
      status: isProductStatus(status) ? status : undefined,
      price,
      stock_quantity: madeToOrder ? null : stock,
      stores,
      category_ids: categoryIds,
      meta_title: nullableText(form, "meta_title"),
      meta_description: nullableText(form, "meta_description"),
      lead_time_days: leadTimeDays,
      specs,
      faq,
    },
  };
}

export function parseCategoryForm(form: FormData): Parsed<CategoryPayload> {
  const errors: FieldErrors = {};
  const payload = {
    name: text(form, "name"),
    slug: optionalText(form, "slug"),
    parent_id: integer(text(form, "parent_id")),
    position: position(form, "position", errors, "position"),
    description: nullableText(form, "description"),
    meta_title: nullableText(form, "meta_title"),
    meta_description: nullableText(form, "meta_description"),
  };

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, payload };
}

export function parseStoreSeoForm(form: FormData): StoreSeoPayload {
  const vatId = nullableText(form, "vat_id");
  const countryCode = nullableText(form, "country_code");

  return {
    title_template: nullableText(form, "title_template"),
    meta_description: nullableText(form, "meta_description"),
    og_image_media_id: integer(text(form, "og_image_media_id")),
    is_indexable: checked(form, "is_indexable"),
    organization: {
      name: nullableText(form, "organization_name"),
      vat_id: vatId === null ? null : vatId.replace(/[\s-]/g, ""),
      street_address: nullableText(form, "street_address"),
      postal_code: nullableText(form, "postal_code"),
      city: nullableText(form, "city"),
      country_code: countryCode === null ? null : countryCode.toUpperCase(),
      email: nullableText(form, "email"),
      phone: nullableText(form, "phone"),
      social_links: text(form, "social_links")
        .split(/\s+/)
        .filter((link) => link !== ""),
    },
  };
}

export function deleteConfirmed(form: FormData): boolean {
  return form.get("confirmed") === "yes";
}
