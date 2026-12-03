import { buttonClassName } from "@multitenant/ui";
import { Link } from "react-router";

import { fetchProducts } from "~/catalogue/catalogue.server";
import { type Category, categoryHref, childrenOf } from "~/catalogue/categories";
import { DEFAULT_SORT } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { useCategories } from "~/catalogue/use-categories";
import { EmptyState } from "~/components/empty-state";
import { ProductGrid } from "~/components/product-card";
import { catalogueFacts, FACTS_SAMPLE_SIZE } from "~/home/catalogue-facts";
import "~/home/primary-home.css";
import { PrimaryHome } from "~/home/primary-home";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/home";

const FEATURED_COUNT = 8;
const PRIMARY_FEATURED_COUNT = 4;

export const handle = { photoCredits: true };

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, store } = storefrontOf(context);

  if (!store.isPrimary) {
    const { data: products } = await fetchProducts(
      api,
      { sort: DEFAULT_SORT, page: 1 },
      request.signal,
      FEATURED_COUNT,
    );

    return { primary: false as const, products };
  }

  const [featured, byPrice] = await Promise.all([
    fetchProducts(api, { sort: DEFAULT_SORT, page: 1 }, request.signal, PRIMARY_FEATURED_COUNT),
    fetchProducts(api, { sort: "price", page: 1 }, request.signal, FACTS_SAMPLE_SIZE),
  ]);

  return {
    primary: true as const,
    products: featured.data,
    facts: catalogueFacts(byPrice.data, byPrice.meta.total),
  };
}

const PRIMARY_DESCRIPTION =
  "Wydruki 3D: figurki, doniczki, lampki, organizery i części zamienne. Zamówisz bez zakładania konta.";

export function meta({ matches, loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  const name = matches[0].loaderData?.store.name;

  if (loaderData?.primary === true && name !== undefined) {
    const description =
      loaderData.facts.total > 0
        ? PRIMARY_DESCRIPTION
        : `Sklep internetowy ${name} z wydrukami 3D.`;

    return [
      ...pageMeta(name, {
        title: `${name}: wydruki 3D do domu, biurka i kolekcji`,
        description,
      }),
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: name },
      { property: "og:title", content: `${name}: wydruki 3D do domu, biurka i kolekcji` },
      { property: "og:description", content: description },
      { name: "site-kind", content: "other" },
      { name: "page-type", content: "product" },
    ];
  }

  return pageMeta(name, {
    title: name ?? "Sklep",
    description: name === undefined ? null : `Sklep internetowy ${name}: produkty i kategorie.`,
  });
}

function CategoryTile({ category }: { category: Category }) {
  const children = childrenOf(category);

  return (
    <Link
      to={categoryHref(category)}
      className="group flex h-full flex-col justify-between gap-6 rounded-lg border border-hairline bg-surface p-6 transition-shadow duration-200 hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="flex flex-col gap-2">
        <h3 className="text-heading-lg text-ink">{category.name}</h3>
        {children.length > 0 && (
          <p className="text-body-sm text-ink-mute">
            {children.map((child) => child.name).join(" · ")}
          </p>
        )}
      </div>
      <span className="text-body-sm text-accent-text">
        Przeglądaj <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const categories = useCategories();
  const [first] = categories;

  if (loaderData.primary) {
    return (
      <PrimaryHome
        store={store}
        categories={categories}
        products={loaderData.products}
        facts={loaderData.facts}
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-20 px-4 py-16 sm:px-6 sm:py-20">
      <section className="flex max-w-3xl flex-col items-start gap-5">
        <p className="text-micro font-medium text-accent-text uppercase">Sklep internetowy</p>
        <h1 className="text-display-xl">{store.name}</h1>
        {first !== undefined && (
          <Link to={categoryHref(first)} className={buttonClassName()}>
            Zobacz {first.name.toLocaleLowerCase(store.locale)}
          </Link>
        )}
      </section>

      {categories.length > 0 && (
        <section aria-labelledby="home-categories" className="flex flex-col gap-6">
          <h2 id="home-categories" className="text-display-md">
            Kategorie
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryTile category={category} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="home-products" className="flex flex-col gap-6">
        <h2 id="home-products" className="text-display-md">
          Polecane produkty
        </h2>
        {loaderData.products.length > 0 ? (
          <ProductGrid products={loaderData.products} />
        ) : (
          <EmptyState title="Brak produktów">
            Ten sklep nie ma jeszcze produktów w ofercie.
          </EmptyState>
        )}
      </section>
    </main>
  );
}
