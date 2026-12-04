import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import { CategoryForm } from "./categories/category-form";
import type { AdminCategory, AdminProduct, AdminStore } from "./lib/admin-data";
import { ProductForm } from "./products/product-form";
import { ProductImages } from "./products/product-images";
import { StoreForm } from "./stores/store-form";

const store: AdminStore = {
  id: 2,
  slug: "auto-gadzety",
  name: "Auto gadżety",
  is_primary: false,
  is_active: true,
  currency: "PLN",
  locale: "pl",
  order_number_prefix: "AUTO",
  theme: { accent: "#0f5fa8", accent_dark: null, preset: "auto" },
  logo_url: null,
  domains: [
    { id: 2, host: "auto.multitenant.localhost", is_primary: true },
    { id: 4, host: "auto.example.com", is_primary: false },
  ],
  created_at: null,
  updated_at: null,
};

const categories: AdminCategory[] = [
  {
    id: 9,
    store_id: 2,
    parent_id: null,
    name: "Uchwyty",
    slug: "uchwyty",
    position: 0,
    children: [
      { id: 10, store_id: 2, parent_id: 9, name: "Magnetyczne", slug: "magnetyczne", position: 0 },
    ],
  },
];

const product: AdminProduct = {
  id: 11,
  name: "Uchwyt na telefon",
  slug: "uchwyt-na-telefon",
  sku: "AUTO-UCH",
  description: "Opis",
  status: "active",
  price: { amount: 4500, currency: "PLN" },
  stock_quantity: null,
  availability: "made_to_order",
  stores: [{ id: 2, slug: "auto-gadzety", name: "Auto gadżety", is_visible: false, position: 3 }],
  categories: [categories[0]?.children?.[0] ?? categories[0]].filter((item) => item !== undefined),
  images: [{ id: 1, url: "/storage/a.jpg", alt: null, position: 0 }],
  created_at: null,
  updated_at: null,
};

let current: React.ReactNode = null;

function Current() {
  return current;
}

const Stub = createRoutesStub([{ path: "/", Component: Current }]);

function render(element: React.ReactNode): string {
  current = element;

  return renderToString(<Stub initialEntries={["/"]} />);
}

describe("admin forms render on the server", () => {
  it("renders the store form with domains, the primary domain and validation errors", () => {
    const html = render(
      <StoreForm
        store={store}
        primaryStoreName="Druk 3D"
        submitLabel="Zapisz"
        failure={{
          status: 422,
          message: "Popraw zaznaczone pola i spróbuj ponownie.",
          errors: { "domains.1.host": "Zły host.", domains: "Exactly one domain must be primary." },
        }}
      />,
    );

    expect(html).toContain('value="auto.example.com"');
    expect(html).toContain("Zły host.");
    expect(html).toContain("Exactly one domain must be primary.");
    expect(html).toMatch(/name="primary_domain" checked="" value="0"/);
  });

  it("renders the product form with assignments, made-to-order stock and categories", () => {
    const html = render(
      <ProductForm
        product={product}
        stores={[
          {
            id: 1,
            name: "Druk 3D",
            theme: { accent: "#c2410c", accent_dark: null, preset: "druk" },
          },
          { id: 2, name: "Auto gadżety", theme: store.theme },
        ]}
        categories={[{ store: { id: 2, name: "Auto gadżety" }, categories }]}
        submitLabel="Zapisz"
      />,
    );

    expect(html).toContain('value="45,00"');
    expect(html).toMatch(/name="stock_mode" checked="" value="made_to_order"/);
    expect(html).toMatch(/name="store_position_2"[^>]*value="3"/);
    expect(html).toMatch(/name="category_ids"[^>]*checked=""[^>]*value="10"/);
  });

  it("renders the image manager", () => {
    const html = render(<ProductImages product={product} errors={{ image: "Za duży plik." }} />);

    expect(html).toContain('src="/storage/a.jpg"');
    expect(html).toContain("Za duży plik.");
  });

  it("does not offer a category or its children as its own parent", () => {
    const [root] = categories;
    const html = render(
      root === undefined ? null : (
        <CategoryForm storeId={1} tree={categories} category={root} submitLabel="Zapisz" />
      ),
    );

    expect(html).not.toContain('<option value="9"');
    expect(html).not.toContain('<option value="10"');
  });
});
