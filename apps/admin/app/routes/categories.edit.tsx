import { unwrap } from "@multitenant/api-client";
import { Card } from "@multitenant/ui";
import { data, redirect } from "react-router";

import { categoryTree } from "~/categories/categories.server";
import { CategoryForm } from "~/categories/category-form";
import { BackLink } from "~/components/back-link";
import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import {
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { findCategory } from "~/lib/admin-data";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
import { deleteConfirmed, parseCategoryForm } from "~/lib/forms";
import { STORE_SCOPE_CHANGED, scopeMatches } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";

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

  return { tree, category, store: { id: store.id, name: store.name } };
}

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
  const { tree, category, store } = loaderData;

  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/categories">Kategorie</BackLink>
      <PageHeader
        title={category.name}
        description={`Kategoria sklepu „${store.name}”.`}
        actions={
          <DeleteForm
            label="Usuń kategorię"
            confirmation={`Usunąć kategorię „${category.name}”?`}
            hiddenFields={{ store_id: String(store.id) }}
          />
        }
      />
      <FailureAlert failure={failureFor(actionData, "delete")} />
      <Card className="max-w-2xl">
        <CategoryForm
          key={`${category.id}-${category.parent_id}-${category.name}`}
          storeId={store.id}
          tree={tree}
          category={category}
          failure={failureFor(actionData, "save")}
          submitLabel="Zapisz zmiany"
        />
      </Card>
    </div>
  );
}
