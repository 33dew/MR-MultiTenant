import { isHrefField, isSafeHref, safeHref } from "./links";
import type { BlockProps, BlockType, PageBlock, PageDocument } from "./types";

export const blockDefaults: { [T in BlockType]: BlockProps[T] } = {
  Hero: {
    eyebrow: "",
    title: "Tytuł strony",
    lead: "",
    primaryLabel: "Przeglądaj produkty",
    primaryHref: "/katalog",
    secondaryLabel: "",
    secondaryHref: "",
    imageAlt: "",
    tone: "light",
  },
  UspBar: { items: [] },
  CategoryTiles: { title: "Kategorie", items: [], linkLabel: "", linkHref: "" },
  ProductGrid: {
    title: "Nowe w sklepie",
    source: "newest",
    category: "",
    products: [],
    limit: 8,
    linkLabel: "",
    linkHref: "",
  },
  Banner: { eyebrow: "", title: "Tytuł banera", text: "", ctaLabel: "", ctaHref: "", tone: "soft" },
  MadeToOrder: { eyebrow: "", title: "Druk na zamówienie", text: "", steps: [] },
  TextImage: {
    eyebrow: "",
    title: "Tytuł sekcji",
    text: "",
    imageAlt: "",
    imageSide: "right",
    items: [],
  },
  LinkTiles: { title: "", items: [] },
};

const choices: Partial<Record<string, readonly string[]>> = {
  "Hero.tone": ["light", "dark"],
  "Banner.tone": ["accent", "dark", "soft"],
  "ProductGrid.source": ["newest", "category", "manual"],
  "TextImage.imageSide": ["left", "right"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBlockType(value: unknown): value is BlockType {
  return typeof value === "string" && Object.hasOwn(blockDefaults, value);
}

function sameShape(fallback: unknown, value: unknown): boolean {
  if (Array.isArray(fallback)) {
    return Array.isArray(value);
  }

  return typeof value === typeof fallback;
}

function arrayItem(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) {
    return null;
  }

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );

  return entries.some(([key, href]) => isHrefField(key) && !isSafeHref(href))
    ? null
    : Object.fromEntries(entries);
}

function normalizeProps<T extends BlockType>(type: T, raw: Record<string, unknown>): BlockProps[T] {
  const defaults = blockDefaults[type];
  const props: Record<string, unknown> = {};

  for (const [key, fallback] of Object.entries(defaults)) {
    const value = raw[key];
    const allowed = choices[`${type}.${key}`];

    if (!sameShape(fallback, value) || (allowed !== undefined && !allowed.includes(String(value)))) {
      props[key] = fallback;
    } else if (Array.isArray(value)) {
      props[key] = value.map(arrayItem).filter((item) => item !== null);
    } else {
      props[key] = isHrefField(key) ? safeHref(value) : value;
    }
  }

  return { ...defaults, ...props };
}

export function normalizePage(raw: unknown): PageDocument {
  const content = isRecord(raw) && Array.isArray(raw.content) ? raw.content : [];
  const ids = new Set<string>();
  const blocks: PageBlock[] = [];

  for (const item of content) {
    if (!isRecord(item) || !isBlockType(item.type) || !isRecord(item.props)) {
      continue;
    }

    const id = item.props.id;

    if (typeof id !== "string" || id === "" || ids.has(id)) {
      continue;
    }

    ids.add(id);
    blocks.push({ type: item.type, props: { ...normalizeProps(item.type, item.props), id } } as PageBlock);
  }

  return { root: { props: {} }, content: blocks };
}
