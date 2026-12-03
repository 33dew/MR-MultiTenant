import { unwrap } from "@multitenant/api-client";
import { Badge, Card, CardTitle, cx } from "@multitenant/ui";
import { data, Link } from "react-router";
import { categoryTree } from "~/categories/categories.server";
import { CategoryForm } from "~/categories/category-form";
import { SelectStore } from "~/categories/select-store";
import { indentClassName } from "~/components/indent";
import { PageHeader } from "~/components/page-header";
import { adminOf, formFailure, orRouteError, redirectWithFlash } from "~/lib/admin.server";
import { type AdminCategory, flattenCategories } from "~/lib/admin-data";
import { invalidForm } from "~/lib/form-errors";
import { parseCategoryForm } from "~/lib/forms";
import { STORE_SCOPE_CHANGED, scopeMatches } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/categories";

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);

  if (store === null) {
    return { store: null, tree: [], stores: stores.map(({ id, name }) => ({ id, name })) };
  }

  return {
    store: { id: store.id, name: store.name },
    tree: await orRouteError(categoryTree(api, store.id, request.signal)),
    stores: [],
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

function CategoryRow({ category, depth }: { category: AdminCategory; depth: number }) {
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className={cx("flex min-w-0 items-center gap-2", indentClassName(depth))}>
        {depth > 0 && (
          <span aria-hidden="true" className="text-ink-mute">
            ↳
          </span>
        )}
        <Link
          to={`/categories/${category.id}`}
          className="truncate font-medium text-ink underline-offset-4 hover:text-accent-text hover:underline"
        >
          {category.name}
        </Link>
        <span className="truncate text-caption text-ink-mute">{category.slug}</span>
      </div>
      <Badge className="tabular-nums">{category.products_count ?? 0} prod.</Badge>
    </li>
  );
}

export default function Categories({ loaderData, actionData }: Route.ComponentProps) {
  const { store, tree, stores } = loaderData;

  if (store === null) {
    return (
      <div className="flex flex-col gap-8">
        <PageHeader title="Kategorie" description="Drzewo kategorii wybranego sklepu." />
        <SelectStore stores={stores} redirectTo="/categories" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Kategorie" description={`Drzewo kategorii sklepu „${store.name}”.`} />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        {tree.length === 0 ? (
          <p className="rounded-lg border border-hairline bg-canvas-soft p-6 text-body text-ink-mute">
            Ten sklep nie ma jeszcze kategorii.
          </p>
        ) : (
          <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-surface">
            {flattenCategories(tree).map(({ category, depth }) => (
              <CategoryRow key={category.id} category={category} depth={depth} />
            ))}
          </ul>
        )}
        <Card className="flex flex-col gap-5">
          <CardTitle>Nowa kategoria</CardTitle>
          <CategoryForm
            storeId={store.id}
            tree={tree}
            failure={actionData}
            submitLabel="Dodaj kategorię"
          />
        </Card>
      </div>
    </div>
  );
}
