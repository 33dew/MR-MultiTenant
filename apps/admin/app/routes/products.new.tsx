import { unwrap } from "@multitenant/api-client";
import { data } from "react-router";

import { PageHeader } from "~/components/page-header";
import { adminOf, formFailure, orRouteError, redirectWithFlash } from "~/lib/admin.server";
import { trail } from "~/lib/crumbs";
import { invalidForm } from "~/lib/form-errors";
import { parseProductForm } from "~/lib/forms";
import { productLocation } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";
import { ProductForm } from "~/products/product-form";
import { categoriesByStore } from "~/products/products.server";
import { scopedPreviewStore } from "~/seo/search-preview";

import type { Route } from "./+types/products.new";

export const handle = trail({ label: "Produkty", href: "/products" }, { label: "Nowy produkt" });

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, stores, store } = adminOf(context);

  return {
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
    previewStore: scopedPreviewStore(store, stores),
    categories: await orRouteError(categoriesByStore(api, stores, request.signal)),
  };
}

export function meta() {
  return [{ title: pageTitle("Nowy produkt") }];
}

export async function action({ request, context }: Route.ActionArgs) {
  const { api, session, store } = adminOf(context);
  const form = await request.formData();
  const parsed = parseProductForm(form);

  if (!parsed.ok) {
    return data(invalidForm(parsed.errors, form), { status: 422 });
  }

  try {
    const { data: product } = await unwrap(
      api.POST("/v1/admin/products", { body: parsed.payload }),
    );
    const location = productLocation(product, store?.id ?? null);

    return redirectWithFlash(session, location, {
      tone: "success",
      message:
        location === "/products"
          ? `Utworzono produkt „${product.name}”. Nie jest przypisany do wybranego sklepu, więc nie ma go na liście.`
          : `Utworzono produkt „${product.name}”. Możesz dodać zdjęcia.`,
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function NewProduct({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="Nowy produkt" />
      <ProductForm
        stores={loaderData.stores}
        categories={loaderData.categories}
        failure={actionData}
        submitLabel="Utwórz produkt"
        previewStore={loaderData.previewStore}
      />
    </>
  );
}
