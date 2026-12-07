import { unwrap } from "@multitenant/api-client";
import { EmptyState } from "@multitenant/ui";
import { data } from "react-router";

import { categoryTree } from "~/categories/categories.server";
import { CategoryForm } from "~/categories/category-form";
import { CategoryTree, StoreTabs } from "~/categories/category-tree";
import { PageHeader } from "~/components/page-header";
import { Panel } from "~/components/panel";
import { adminOf, formFailure, orRouteError, redirectWithFlash } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { invalidForm } from "~/lib/form-errors";
import { parseCategoryForm } from "~/lib/forms";
import { STORE_SCOPE_CHANGED, scopeMatches } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";
import { previewStore } from "~/seo/search-preview";

import type { Route } from "./+types/categories";

export const handle = section("Kategorie", "/categories");

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);

  return {
    store: store === null ? null : { id: store.id, name: store.name },
    previewStore: previewStore(store),
    tree: store === null ? [] : await orRouteError(categoryTree(api, store.id, request.signal)),
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
  };
}

export function meta() {
  return [{ title: pageTitle("Kategorie") }];
}

export async function action({ request, context }: Route.ActionArgs) {
  const { api, session, store } = adminOf(context);

  if (store === null) {
    return redirectWithFlash(session, "/categories", {
      tone: "danger",
      message: "Najpierw wybierz sklep.",
    });
  }

  const form = await request.formData();

  if (!scopeMatches(form.get("store_id"), store.id)) {
    return redirectWithFlash(session, "/categories", {
      tone: "danger",
      message: STORE_SCOPE_CHANGED,
    });
  }

  const parsed = parseCategoryForm(form);

  if (!parsed.ok) {
    return data(invalidForm(parsed.errors, form), { status: 422 });
  }

  try {
    const { data: category } = await unwrap(
      api.POST("/v1/admin/categories", {
        params: { header: { "X-Store-Id": store.id } },
        body: parsed.payload,
      }),
    );

    return redirectWithFlash(session, "/categories", {
      tone: "success",
      message: `Dodano kategorię „${category.name}”.`,
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function Categories({ loaderData, actionData }: Route.ComponentProps) {
  const { store, tree, stores, previewStore } = loaderData;

  return (
    <>
      <PageHeader
        title="Kategorie"
        description={
          store === null
            ? "Kategorie są osobne dla każdego sklepu."
            : `Drzewo kategorii sklepu „${store.name}”.`
        }
      />
      <StoreTabs stores={stores} storeId={store?.id ?? null} label="Sklep z kategoriami" />
      {store === null ? (
        <EmptyState eyebrow="Wybierz sklep" title="Najpierw wybierz sklep">
          Kategorie i ich kolejność ustawiasz osobno dla każdego sklepu. Wybierz sklep powyżej albo
          w górnym pasku.
        </EmptyState>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <div className="min-w-0 flex-[3_1_30rem]">
            {tree.length === 0 ? (
              <EmptyState eyebrow="0 kategorii" title="Ten sklep nie ma jeszcze kategorii.">
                Dodaj pierwszą w formularzu obok.
              </EmptyState>
            ) : (
              <CategoryTree tree={tree} storeName={store.name} />
            )}
          </div>
          <Panel title="Nowa kategoria" titleId="new-category-title" className="flex-[2_1_20rem]">
            <CategoryForm
              storeId={store.id}
              tree={tree}
              failure={actionData}
              submitLabel="Dodaj kategorię"
              previewStore={previewStore}
            />
          </Panel>
        </div>
      )}
    </>
  );
}
