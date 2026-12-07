import type { Money, StockAvailabilityValue, StorePreset } from "@multitenant/ui";

export type HeroProps = {
  eyebrow: string;
  title: string;
  lead: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  imageId: number | null;
  imageAlt: string;
  tone: "light" | "dark";
};

export type UspBarProps = {
  items: Array<{ title: string; text: string }>;
};

export type CategoryTilesProps = {
  title: string;
  items: Array<{ category: string; description: string }>;
  linkLabel: string;
  linkHref: string;
};

export type ProductSource = "newest" | "category" | "manual";

export type ProductGridProps = {
  title: string;
  source: ProductSource;
  category: string;
  products: Array<{ product: string }>;
  limit: number;
  linkLabel: string;
  linkHref: string;
};

export type BannerProps = {
  eyebrow: string;
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  imageId: number | null;
  imageAlt: string;
  tone: "accent" | "dark" | "soft";
};

export type MadeToOrderProps = {
  eyebrow: string;
  title: string;
  text: string;
  steps: Array<{ label: string; title: string; text: string }>;
};

export type TextImageProps = {
  eyebrow: string;
  title: string;
  text: string;
  imageId: number | null;
  imageAlt: string;
  imageSide: "left" | "right";
  items: Array<{ label: string; title: string; text: string }>;
};

export type LinkTilesProps = {
  title: string;
  items: Array<{ label: string; text: string; href: string }>;
};

export type GalleryLayout = "grid" | "carousel";

export type GalleryProps = {
  title: string;
  layout: GalleryLayout;
  items: Array<{ imageId: number | null; alt: string; caption: string }>;
};

export type NewsletterProps = {
  eyebrow: string;
  title: string;
  text: string;
  buttonLabel: string;
  tone: "accent" | "dark" | "soft";
};

export type BlockProps = {
  Hero: HeroProps;
  UspBar: UspBarProps;
  CategoryTiles: CategoryTilesProps;
  ProductGrid: ProductGridProps;
  Banner: BannerProps;
  MadeToOrder: MadeToOrderProps;
  TextImage: TextImageProps;
  LinkTiles: LinkTilesProps;
  Gallery: GalleryProps;
  Newsletter: NewsletterProps;
};

export type BlockType = keyof BlockProps;

export type PageBlock<T extends BlockType = BlockType> = {
  [K in T]: { type: K; props: { id: string } & BlockProps[K] };
}[T];

export interface PageDocument {
  root: { props: Record<string, never> };
  content: PageBlock[];
}

export interface BlockCategory {
  slug: string;
  name: string;
  href: string;
  children: BlockCategory[];
}

export interface BlockProduct {
  slug: string;
  name: string;
  href: string;
  price: Money;
  availability: StockAvailabilityValue;
  stockQuantity: number | null;
  image: { src: string; alt: string | null } | null;
}

export interface BlockMediaVariant {
  width: number;
  height: number;
  url: string;
}

export interface BlockMedia {
  id: number;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  focalPoint: { x: number; y: number } | null;
  variants: BlockMediaVariant[];
}

export interface BlockData {
  preset: StorePreset;
  locale: string;
  categories: BlockCategory[];
  products: Record<string, BlockProduct>;
  lists: Record<string, string[]>;
  media: Record<string, BlockMedia>;
}
