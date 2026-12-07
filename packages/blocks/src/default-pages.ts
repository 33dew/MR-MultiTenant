import type { StorePreset } from "@multitenant/ui";

import type { BlockProps, BlockType, PageBlock, PageDocument } from "./types";

function block<T extends BlockType>(type: T, index: number, props: BlockProps[T]): PageBlock<T> {
  return { type, props: { id: `${type}-default-${index}`, ...props } };
}

function page(...blocks: Array<(index: number) => PageBlock>): PageDocument {
  return { root: { props: {} }, content: blocks.map((build, index) => build(index + 1)) };
}

const everyCategory = (title: string) => (index: number) =>
  block("CategoryTiles", index, { title, items: [], linkLabel: "", linkHref: "" });

const newest =
  (title: string, limit: number, linkLabel: string) =>
  (index: number): PageBlock =>
    block("ProductGrid", index, {
      title,
      source: "newest",
      category: "",
      products: [],
      limit,
      linkLabel,
      linkHref: "/katalog?sort=newest",
    });

const homePages: Record<StorePreset, () => PageDocument> = {
  druk: () =>
    page(
      (index) =>
        block("Hero", index, {
          eyebrow: "Sklep z wydrukami 3D",
          title: "Drukowane warstwa po warstwie.",
          lead: "Część rzeczy leży na półce i wychodzi od ręki. Resztę drukujemy dopiero, gdy zamówisz — przy produkcie zawsze widać, który to przypadek.",
          primaryLabel: "Przeglądaj produkty",
          primaryHref: "/katalog",
          secondaryLabel: "Jak działa druk na zamówienie",
          secondaryHref: "#na-zamowienie",
          imageId: null,
          imageAlt: "",
          tone: "light",
        }),
      (index) =>
        block("UspBar", index, {
          items: [
            { title: "W magazynie", text: "Wysyłamy od ręki." },
            { title: "Na zamówienie", text: "Drukujemy po opłaceniu." },
            { title: "Brak", text: "Chwilowo niedostępny, nie da się dodać do koszyka." },
          ],
        }),
      everyCategory("Kategorie"),
      newest("Nowe w sklepie", 8, "Zobacz wszystkie nowości"),
      (index) =>
        block("MadeToOrder", index, {
          eyebrow: "Druk na zamówienie",
          title: "Nie trzymamy wszystkiego na półce. Drukujemy dla Ciebie.",
          text: "Produkty „na zamówienie” drukujemy po zaksięgowaniu płatności.\n\nMasz w koszyku rzeczy z magazynu i na zamówienie? Wysyłamy wszystko w jednej paczce, gdy ostatni wydruk będzie gotowy.",
          steps: [
            { label: "01 · zamówienie", title: "Płacisz", text: "Zamówienie trafia do kolejki." },
            { label: "02 · druk", title: "Drukujemy", text: "Status „W realizacji”." },
            {
              label: "03 · kontrola",
              title: "Sprawdzamy",
              text: "Usuwamy podpory i sprawdzamy wymiary.",
            },
            { label: "04 · wysyłka", title: "Wysyłamy", text: "Status „Wysłane”." },
          ],
        }),
    ),
  auto: () =>
    page(
      (index) =>
        block("Hero", index, {
          eyebrow: "Akcesoria do auta · drukowane w 3D",
          title: "Akcesoria, które pasują do Twojego auta.",
          lead: "Przy każdym produkcie podajemy wymiary mocowania. Sprawdź je w aucie, zanim zamówisz.",
          primaryLabel: "Wszystkie produkty",
          primaryHref: "/katalog",
          secondaryLabel: "",
          secondaryHref: "",
          imageId: null,
          imageAlt: "",
          tone: "dark",
        }),
      everyCategory("Gdzie w aucie?"),
      newest("Najnowsze", 6, "Wszystkie produkty"),
    ),
  zabawki: () =>
    page(
      (index) =>
        block("Hero", index, {
          eyebrow: "",
          title: "zabawki, które się zginają, składają i kombinują.",
          lead: "",
          primaryLabel: "wszystkie zabawki",
          primaryHref: "/katalog",
          secondaryLabel: "",
          secondaryHref: "",
          imageId: null,
          imageAlt: "",
          tone: "light",
        }),
      everyCategory("rodzaj zabawy"),
      newest("nowe na półce", 4, "zobacz wszystkie"),
      (index) =>
        block("Banner", index, {
          eyebrow: "bezpiecznie, wprost",
          title: "Wiek i małe elementy piszemy przy każdej zabawce.",
          text: "",
          ctaLabel: "",
          ctaHref: "",
          imageId: null,
          imageAlt: "",
          tone: "soft",
        }),
    ),
};

export function defaultHomePage(preset: StorePreset): PageDocument {
  return homePages[preset]();
}
