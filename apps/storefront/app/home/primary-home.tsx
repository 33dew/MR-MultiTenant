import { buttonClassName, cx, formatMoney } from "@multitenant/ui";
import { useRef } from "react";
import { Link } from "react-router";

import { type Category, categoryHref, childrenOf } from "~/catalogue/categories";
import { CATALOGUE_PATH, productCountLabel } from "~/catalogue/listing";
import type { ProductSummary } from "~/catalogue/product";
import { ProductGrid } from "~/components/product-card";
import type { Storefront } from "~/store/storefront";

import type { CatalogueFacts } from "./catalogue-facts";
import { categoryPhoto, heroPhoto, type Photo } from "./photos";
import { KIT_STYLESHEETS, useMoment, useMotion } from "./use-taste-kit";

const MIN_CHAPTERS = 3;
const MAX_CHAPTERS = 5;

const gutter = "px-4 sm:px-6";
const wrap = "wrap mx-auto w-full max-w-6xl";

const blurbs = new Map<string, string>([
  ["figurki-i-modele", "Figurki przegubowe, stwory fantasy i modele budynków w skali."],
  ["dom-i-dekoracje", "Doniczki, lampki i dekoracje na półkę albo parapet."],
  ["organizery-i-biuro", "Organizery i uchwyty, które robią porządek na biurku."],
  ["czesci-zamienne", "Zębatki i drobne części do sprzętu, którego używasz w domu."],
]);

interface Chapter {
  category: Category;
  photo: Photo;
  text: string;
}

function chaptersOf(categories: readonly Category[]): Chapter[] {
  return categories
    .flatMap((category) => {
      const photo = categoryPhoto(category.slug);
      const text =
        blurbs.get(category.slug) ??
        childrenOf(category)
          .map((child) => child.name)
          .join(", ");

      return photo === null ? [] : [{ category, photo, text }];
    })
    .slice(0, MAX_CHAPTERS);
}

function StandIn({
  photo,
  className,
  sizes,
  priority = false,
}: {
  photo: Photo;
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      data-source="stand-in"
      data-subject={photo.subject}
    />
  );
}

function Hero({ store, facts }: { store: Storefront; facts: CatalogueFacts }) {
  return (
    <section
      className={cx("hero flex h-[max(var(--screen),36rem)] pt-4 pb-6 sm:pt-6", gutter)}
      data-enter=""
      aria-labelledby="hero-title"
    >
      <div className={cx(wrap, "relative isolate flex items-end")}>
        <div className="hero__media absolute inset-0 -z-10 overflow-hidden rounded-xl bg-canvas-soft">
          <StandIn
            photo={heroPhoto}
            sizes="(max-aspect-ratio: 4/3) 134vh, 100vw"
            priority
            className="size-full object-cover object-[50%_35%]"
          />
        </div>
        <div className="hero-text flex w-full flex-col items-start gap-5 rounded-b-xl bg-surface-inverse p-6 text-ink-inverse sm:max-w-xl sm:rounded-tr-xl sm:rounded-br-none sm:p-10">
          <h1 id="hero-title" className="text-display-lg sm:text-display-2xl">
            Wydruki 3D do domu, biurka i kolekcji
          </h1>
          <p className="text-body-lg text-ink-inverse">
            Figurki, doniczki, lampki, organizery i części zamienne.
            {facts.total > 0 && facts.lowestPrice !== null && (
              <>
                {" "}
                {productCountLabel(facts.total)} w katalogu, ceny od{" "}
                <span className="whitespace-nowrap">
                  {formatMoney(facts.lowestPrice, store.locale)}
                </span>
                .
              </>
            )}
          </p>
          <Link to={CATALOGUE_PATH} className={cx("btn btn--primary", buttonClassName())}>
            Zobacz katalog
          </Link>
        </div>
      </div>
    </section>
  );
}

function CategoryChapters({ chapters }: { chapters: readonly Chapter[] }) {
  const section = useRef<HTMLElement>(null);

  useMoment(section);

  return (
    <section
      ref={section}
      id="kategorie"
      data-moment="photo-chapters"
      aria-labelledby="categories-title"
      className={gutter}
    >
      <div className={cx(wrap, "mo-ph py-16 sm:py-20")}>
        <div className="mo-ph__head">
          <h2 id="categories-title" className="text-display-md sm:text-display-lg">
            Figurki, dekoracje, organizery i części
          </h2>
          <p className="text-body-lg text-ink-secondary">
            Od smoka na półkę po zębatkę, której nie ma już w sklepie z częściami.
          </p>
          <ul aria-label="Kategorie" className="flex flex-wrap gap-2">
            {chapters.map(({ category }) => (
              <li key={category.id}>
                <Link
                  to={categoryHref(category)}
                  className="inline-flex h-10 items-center rounded-full border border-hairline px-4 text-body text-ink transition-colors hover:border-hairline-strong hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <ol className="mo-ph__list">
          {chapters.map(({ category, photo, text }) => (
            <li key={category.id} className="mo-ph__ch">
              <figure className="mo-ph__pic">
                <StandIn
                  photo={photo}
                  sizes="(max-aspect-ratio: 1/1) 90vh, (min-width: 75rem) 72rem, 100vw"
                />
              </figure>
              <h3>{category.name}</h3>
              {text !== "" && <p>{text}</p>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function MadeToOrder({ madeToOrder, total }: { madeToOrder: number; total: number }) {
  const section = useRef<HTMLElement>(null);

  useMoment(section);

  return (
    <section
      ref={section}
      className={cx("statement flex min-h-svh items-center bg-canvas-soft py-20", gutter)}
      data-moment="word-highlight"
      aria-label="Druk na zamówienie"
    >
      <div className={wrap}>
        <p className="mo-wh__text text-ink">
          <strong>
            {madeToOrder} z {total}
          </strong>{" "}
          produktów drukujemy dopiero wtedy, gdy ktoś je zamówi, osobno dla każdego zamówienia.
          Rozpoznasz je po etykiecie „Na zamówienie” przy cenie.
        </p>
      </div>
    </section>
  );
}

const questions: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: "Czy muszę zakładać konto?",
    answer:
      "Nie. Zamówienie złożysz jako gość, wystarczą e-mail i adres dostawy. Konto zapamięta adresy i pokaże historię zamówień.",
  },
  {
    question: "Ile kosztuje dostawa?",
    answer:
      "Do całego zamówienia doliczamy jedną stałą stawkę. Zobaczysz ją w koszyku, zanim cokolwiek zamówisz.",
  },
  {
    question: "Jak zapłacę?",
    answer:
      "Płatności online jeszcze nie działają. Zamówienie dostaje status „Oczekuje na płatność”, a potwierdzenie przychodzi na e-mail.",
  },
  {
    question: "Czy to konto działa w innych sklepach?",
    answer:
      "Tak. Jedno konto obsługuje wszystkie nasze sklepy, a koszyk i zamówienia każdy sklep prowadzi osobno.",
  },
];

function Questions({ heading }: { heading: "h2" | "h3" }) {
  const Heading = heading;

  return (
    <div className="grid content-center gap-x-6 gap-y-10 py-20 md:grid-cols-2">
      <Heading id="questions-title" className="text-display-md">
        Konto, dostawa i płatność
      </Heading>
      <dl className="flex flex-col gap-8">
        {questions.map(({ question, answer }) => (
          <div key={question} className="flex flex-col gap-2">
            <dt className="text-heading-md text-ink">{question}</dt>
            <dd className="text-body-lg text-ink-secondary">{answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Featured({ products }: { products: readonly ProductSummary[] }) {
  const hasProducts = products.length > 0;

  return (
    <section
      aria-labelledby={hasProducts ? "featured-title" : "questions-title"}
      className={gutter}
    >
      <div className={cx(wrap, "grid auto-rows-[minmax(100svh,auto)]")}>
        {hasProducts && (
          <div className="flex flex-col justify-center gap-10 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="featured-title" className="text-display-md sm:text-display-lg">
                Wydruki 3D z katalogu
              </h2>
              <Link to={CATALOGUE_PATH} className="link text-body-lg text-accent-text">
                Wszystkie produkty
              </Link>
            </div>
            <ProductGrid products={products} />
          </div>
        )}
        <Questions heading={hasProducts ? "h3" : "h2"} />
      </div>
    </section>
  );
}

function Closing({ store, empty }: { store: Storefront; empty: boolean }) {
  return (
    <section
      aria-labelledby="closing-title"
      className={cx(
        "flex min-h-svh overflow-hidden bg-accent py-20 text-accent-foreground [--action-ink:var(--ink)] [--action:var(--canvas)] [--bg:var(--accent)]",
        gutter,
      )}
    >
      <div className={cx(wrap, "flex flex-col justify-between gap-12")}>
        <div className="flex flex-col items-start gap-6">
          <h2 id="closing-title" className="max-w-3xl text-display-md sm:text-display-lg">
            {empty
              ? `Katalog sklepu ${store.name}`
              : "Figurki, lampki, doniczki i zębatki w jednym katalogu"}
          </h2>
          <p className="max-w-xl text-body-lg">
            Wybierz kategorię, posortuj po cenie albo wyszukaj produkt po nazwie.
          </p>
          <Link
            to={CATALOGUE_PATH}
            className={cx(
              "btn btn--primary",
              buttonClassName(),
              "bg-canvas text-ink hover:bg-canvas-soft focus-visible:outline-canvas active:bg-canvas-soft",
            )}
          >
            Zobacz katalog
          </Link>
        </div>
        <p
          aria-hidden="true"
          className="text-[clamp(4.5rem,25vw,24rem)] leading-[0.8] font-light tracking-[-0.045em] whitespace-nowrap"
        >
          {store.name}
        </p>
      </div>
    </section>
  );
}

export interface PrimaryHomeProps {
  store: Storefront;
  categories: readonly Category[];
  products: readonly ProductSummary[];
  facts: CatalogueFacts;
}

function chaptersKey(chapters: readonly Chapter[]): string {
  return JSON.stringify(
    chapters.map(({ category, photo, text }) => [category.id, category.name, photo.src, text]),
  );
}

export function PrimaryHome({ store, categories, products, facts }: PrimaryHomeProps) {
  const chapters = chaptersOf(categories);
  const madeToOrder = facts.madeToOrder;
  const showStatement = madeToOrder !== null && madeToOrder > 0 && madeToOrder < facts.total;

  useMotion();

  return (
    <main className="taste-home flex flex-col">
      {KIT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <Hero store={store} facts={facts} />
      {chapters.length >= MIN_CHAPTERS && (
        <CategoryChapters key={chaptersKey(chapters)} chapters={chapters} />
      )}
      {showStatement && (
        <MadeToOrder
          key={`${madeToOrder}/${facts.total}`}
          madeToOrder={madeToOrder}
          total={facts.total}
        />
      )}
      <Featured products={products} />
      <Closing store={store} empty={facts.total === 0} />
    </main>
  );
}
