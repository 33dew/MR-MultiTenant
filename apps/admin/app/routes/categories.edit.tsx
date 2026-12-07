import { unwrap } from "@multitenant/api-client";
import { data, redirect } from "react-router";

import { categoryTree } from "~/categories/categories.server";
import { CategoryForm } from "~/categories/category-form";
import { CategoryTree } from "~/categories/category-tree";
import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import { Panel } from "~/components/panel";
import {
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { findCategory } from "~/lib/admin-data";
import { crumbs } from "~/lib/crumbs";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
import { deleteConfirmed, parseCategoryForm } from "~/lib/forms";
import { STORE_SCOPE_CHANGED, scopeMatches } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";
import { previewStore } from "~/seo/search-preview";

import type { Route } from "./+types/categories.edit";

function categoryId(value: string): number {
  return /^[1-9]\d*$/.test(value) ? Number(value) : notFound();
}

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);

  if (store === null) {
    throw redirect("/categories");
  }

  const tree = await orRouteError(categoryTree(api, store.id, request.signal));
  const category = findCategory(tree, categoryId(params.id)) ?? notFound();

  return {
    tree,
    category,
    store: { id: store.id, name: store.name },
    previewStore: previewStore(store),
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ category }) => [
  { label: "Kategorie", href: "/categories" },
  { label: category.name },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.category.name ?? "Kategoria") }];
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const { api, session, store } = adminOf(context);
  const id = categoryId(params.id);
  const form = await request.formData();

  if (store === null) {
    throw redirect("/categories");
  }

  if (!scopeMatches(form.get("store_id"), store.id)) {
    return redirectWithFlash(session, "/categories", {
      tone: "danger",
      message: STORE_SCOPE_CHANGED,
    });
  }

  const header = { "X-Store-Id": store.id };

  try {
    if (form.get("intent") === "delete") {
      if (!deleteConfirmed(form)) {
        return data(conflict("Potwierdź usunięcie kategorii.", form), { status: 409 });
      }

      await unwrap(
        api.DELETE("/v1/admin/categories/{category}", {
          params: { header, path: { category: id } },
        }),
      );

      return redirectWithFlash(session, "/categories", {
        tone: "success",
        message: "Usunięto kategorię.",
      });
    }

    const parsed = parseCategoryForm(form);

    if (!parsed.ok) {
      return data(invalidForm(parsed.errors, form), { status: 422 });
    }

    await unwrap(
      api.PATCH("/v1/admin/categories/{category}", {
        params: { header, path: { category: id } },
        body: parsed.payload,
      }),
    );

    return redirectWithFlash(session, "/categories", {
      tone: "success",
      message: "Zapisano zmiany w kategorii.",
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function EditCategory({ loaderData, actionData }: Route.ComponentProps) {
  const { tree, category, store, previewStore } = loaderData;

  return (
    <>
      <PageHeader title={category.name} description={`Kategoria sklepu „${store.name}”.`} />
      <FailureAlert failure={failureFor(actionData, "delete")} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-0 flex-[3_1_30rem]">
          <CategoryTree tree={tree} storeName={store.name} currentId={category.id} />
        </div>
        <div className="flex flex-[2_1_20rem] flex-col gap-4.5">
          <Panel title="Edycja kategorii" titleId="edit-category-title">
            <CategoryForm
              key={`${category.id}-${category.parent_id}-${category.name}`}
              storeId={store.id}
              tree={tree}
              category={category}
              failure={failureFor(actionData, "save")}
              submitLabel="Zapisz zmiany"
              previewStore={previewStore}
            />
          </Panel>
          <section className="flex flex-col gap-2 border border-[color-mix(in_oklch,var(--err)_40%,transparent)] p-3.5">
            <h2 className="text-[0.8125rem] font-[650] text-err">Usunięcie</h2>
            <p className="text-xs text-ink-2">
              Produkty z tej kategorii zostaną, tracą tylko przypisanie do niej.
            </p>
            <DeleteForm
              label="Usuń kategorię"
              confirmation={`Usunąć kategorię „${category.name}”?`}
              hiddenFields={{ store_id: String(store.id) }}
              align="start"
            />
          </section>
        </div>
      </div>
    </>
  );
}
