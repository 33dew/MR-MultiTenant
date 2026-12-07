import type { ComponentConfig, Config, Fields, Metadata } from "@puckeditor/core";
import type { ComponentType } from "react";

import { Banner } from "./blocks/banner";
import { CategoryTiles } from "./blocks/category-tiles";
import { Gallery } from "./blocks/gallery";
import { Hero } from "./blocks/hero";
import { LinkTiles } from "./blocks/link-tiles";
import { MadeToOrder } from "./blocks/made-to-order";
import { Newsletter } from "./blocks/newsletter";
import { ProductGrid } from "./blocks/product-grid";
import { TextImage } from "./blocks/text-image";
import { UspBar } from "./blocks/usp-bar";
import { blockData } from "./data";
import { blockDefaults } from "./defaults";
import { MAX_GRID_PRODUCTS } from "./sources";
import type { BlockData, BlockProps } from "./types";

const text = (label: string) => ({ type: "text", label }) as const;
const textarea = (label: string) => ({ type: "textarea", label }) as const;

export const imageField = (label: string) => ({ type: "number", label, min: 1 }) as const;

function withData<Props extends object>(Block: ComponentType<Props & { data: BlockData }>) {
  return function BlockWithData({ puck, ...props }: Props & { puck: { metadata: Metadata } }) {
    return <Block {...(props as Props)} data={blockData(puck.metadata)} />;
  };
}

const heroFields: Fields<BlockProps["Hero"]> = {
  eyebrow: text("Nadtytuł"),
  title: textarea("Tytuł"),
  lead: textarea("Wstęp"),
  primaryLabel: text("Główny przycisk: tekst"),
  primaryHref: text("Główny przycisk: adres"),
  secondaryLabel: text("Drugi przycisk: tekst"),
  secondaryHref: text("Drugi przycisk: adres"),
  imageId: imageField("Zdjęcie"),
  imageAlt: text("Opis zdjęcia (puste: opis z biblioteki)"),
  tone: {
    type: "radio",
    label: "Tło",
    options: [
      { label: "Jasne", value: "light" },
      { label: "Ciemne", value: "dark" },
    ],
  },
};

const hero: ComponentConfig<BlockProps["Hero"]> = {
  label: "Baner główny",
  fields: heroFields,
  defaultProps: blockDefaults.Hero,
  render: withData(Hero),
};

const uspBar: ComponentConfig<BlockProps["UspBar"]> = {
  label: "Pasek zalet",
  fields: {
    items: {
      type: "array",
      label: "Zalety",
      arrayFields: { title: text("Tytuł"), text: text("Opis") },
      defaultItemProps: { title: "", text: "" },
      getItemSummary: (item) => item.title || "Zaleta",
    },
  },
  defaultProps: blockDefaults.UspBar,
  render: withData(UspBar),
};

const categoryTiles: ComponentConfig<BlockProps["CategoryTiles"]> = {
  label: "Kafelki kategorii",
  fields: {
    title: text("Tytuł"),
    items: {
      type: "array",
      label: "Kategorie (puste: wszystkie główne)",
      arrayFields: { category: text("Kategoria (slug)"), description: text("Opis") },
      defaultItemProps: { category: "", description: "" },
      getItemSummary: (item) => item.category || "Kategoria",
    },
    linkLabel: text("Link: tekst"),
    linkHref: text("Link: adres"),
  },
  defaultProps: blockDefaults.CategoryTiles,
  render: withData(CategoryTiles),
};

const productGrid: ComponentConfig<BlockProps["ProductGrid"]> = {
  label: "Siatka produktów",
  fields: {
    title: text("Tytuł"),
    source: {
      type: "select",
      label: "Źródło",
      options: [
        { label: "Najnowsze", value: "newest" },
        { label: "Z kategorii", value: "category" },
        { label: "Wybrane produkty", value: "manual" },
      ],
    },
    category: text("Kategoria (slug, dla źródła „Z kategorii”)"),
    products: {
      type: "array",
      label: "Produkty (dla źródła „Wybrane produkty”)",
      arrayFields: { product: text("Produkt (slug)") },
      defaultItemProps: { product: "" },
      getItemSummary: (item) => item.product || "Produkt",
    },
    limit: { type: "number", label: "Liczba produktów", min: 1, max: MAX_GRID_PRODUCTS },
    linkLabel: text("Link: tekst"),
    linkHref: text("Link: adres"),
  },
  defaultProps: blockDefaults.ProductGrid,
  render: withData(ProductGrid),
};

const banner: ComponentConfig<BlockProps["Banner"]> = {
  label: "Baner",
  fields: {
    eyebrow: text("Nadtytuł"),
    title: text("Tytuł"),
    text: textarea("Tekst"),
    ctaLabel: text("Przycisk: tekst"),
    ctaHref: text("Przycisk: adres"),
    imageId: imageField("Zdjęcie (opcjonalne)"),
    imageAlt: text("Opis zdjęcia (puste: opis z biblioteki)"),
    tone: {
      type: "radio",
      label: "Styl",
      options: [
        { label: "Akcent", value: "accent" },
        { label: "Ciemny", value: "dark" },
        { label: "Delikatny", value: "soft" },
      ],
    },
  },
  defaultProps: blockDefaults.Banner,
  render: withData(Banner),
};

const madeToOrder: ComponentConfig<BlockProps["MadeToOrder"]> = {
  label: "Na zamówienie",
  fields: {
    eyebrow: text("Nadtytuł"),
    title: textarea("Tytuł"),
    text: textarea("Tekst (akapity oddziel pustą linią)"),
    steps: {
      type: "array",
      label: "Kroki",
      arrayFields: { label: text("Etykieta"), title: text("Tytuł"), text: textarea("Opis") },
      defaultItemProps: { label: "", title: "", text: "" },
      getItemSummary: (item) => item.title || "Krok",
    },
  },
  defaultProps: blockDefaults.MadeToOrder,
  render: withData(MadeToOrder),
};

const textImage: ComponentConfig<BlockProps["TextImage"]> = {
  label: "Tekst i zdjęcie",
  fields: {
    eyebrow: text("Nadtytuł"),
    title: text("Tytuł"),
    text: textarea("Tekst"),
    imageId: imageField("Zdjęcie"),
    imageAlt: text("Opis zdjęcia (puste: opis z biblioteki)"),
    imageSide: {
      type: "radio",
      label: "Zdjęcie",
      options: [
        { label: "Po lewej", value: "left" },
        { label: "Po prawej", value: "right" },
      ],
    },
    items: {
      type: "array",
      label: "Punkty",
      arrayFields: { label: text("Etykieta"), title: text("Tytuł"), text: text("Opis") },
      defaultItemProps: { label: "", title: "", text: "" },
      getItemSummary: (item) => item.title || "Punkt",
    },
  },
  defaultProps: blockDefaults.TextImage,
  render: withData(TextImage),
};

const linkTiles: ComponentConfig<BlockProps["LinkTiles"]> = {
  label: "Kafelki z linkami",
  fields: {
    title: text("Tytuł"),
    items: {
      type: "array",
      label: "Kafelki",
      arrayFields: { label: text("Etykieta"), text: text("Opis"), href: text("Adres") },
      defaultItemProps: { label: "", text: "", href: "" },
      getItemSummary: (item) => item.label || "Kafelek",
    },
  },
  defaultProps: blockDefaults.LinkTiles,
  render: withData(LinkTiles),
};

const gallery: ComponentConfig<BlockProps["Gallery"]> = {
  label: "Galeria",
  fields: {
    title: text("Tytuł (opcjonalny)"),
    layout: {
      type: "radio",
      label: "Układ",
      options: [
        { label: "Siatka", value: "grid" },
        { label: "Karuzela", value: "carousel" },
      ],
    },
    items: {
      type: "array",
      label: "Zdjęcia",
      arrayFields: {
        imageId: imageField("Zdjęcie"),
        alt: text("Opis zdjęcia (puste: opis z biblioteki)"),
        caption: text("Podpis"),
      },
      defaultItemProps: { imageId: null, alt: "", caption: "" },
      getItemSummary: (item, index) => item.caption || `Zdjęcie ${(index ?? 0) + 1}`,
    },
  },
  defaultProps: blockDefaults.Gallery,
  render: withData(Gallery),
};

const newsletter: ComponentConfig<BlockProps["Newsletter"]> = {
  label: "Newsletter",
  fields: {
    eyebrow: text("Nadtytuł"),
    title: text("Tytuł"),
    text: textarea("Tekst"),
    buttonLabel: text("Przycisk: tekst"),
    tone: {
      type: "radio",
      label: "Styl",
      options: [
        { label: "Akcent", value: "accent" },
        { label: "Ciemny", value: "dark" },
        { label: "Delikatny", value: "soft" },
      ],
    },
  },
  defaultProps: blockDefaults.Newsletter,
  render: withData(Newsletter),
};

export const blockConfig: Config<BlockProps> = {
  categories: {
    intro: { title: "Wstęp", components: ["Hero", "UspBar"] },
    catalogue: { title: "Katalog", components: ["CategoryTiles", "ProductGrid", "LinkTiles"] },
    content: { title: "Treść", components: ["Banner", "MadeToOrder", "TextImage", "Gallery", "Newsletter"] },
  },
  components: {
    Hero: hero,
    UspBar: uspBar,
    CategoryTiles: categoryTiles,
    ProductGrid: productGrid,
    Banner: banner,
    MadeToOrder: madeToOrder,
    TextImage: textImage,
    LinkTiles: linkTiles,
    Gallery: gallery,
    Newsletter: newsletter,
  },
};

export const blockTypes = Object.keys(blockConfig.components) as Array<keyof BlockProps>;
