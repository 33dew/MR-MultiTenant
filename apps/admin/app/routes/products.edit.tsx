import { unwrap } from "@multitenant/api-client";
import { Badge } from "@multitenant/ui";
import { data } from "react-router";

import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { pageTitleClassName } from "~/components/page-header";
import {
  type AdminRequest,
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { productStatuses } from "~/lib/admin-data";
import { crumbs } from "~/lib/crumbs";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
import { formatDate, formatNumericDateTime } from "~/lib/format";
import { deleteConfirmed, parseProductForm } from "~/lib/forms";
import { productLocation } from "~/lib/store-scope";
import { pageTitle } from "~/navigation";
import { ProductForm } from "~/products/product-form";
import { ProductImages } from "~/products/product-images";
import {
  categoriesByStore,
  deleteImage,
  getProduct,
  uploadImage,
} from "~/products/products.server";

import type { Route } from "./+types/products.edit";

function productId(value: string): number {
  return /^[1-9]\d*$/.test(value) ? Number(value) : notFound();
}

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, stores } = adminOf(context);
  const [product, categories] = await orRouteError(
    Promise.all([
      getProduct(api, productId(params.id), request.signal),
      categoriesByStore(api, stores, request.signal),
    ]),
  );

  return {
    product,
    categories,
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ product }) => [
  { label: "Produkty", href: "/products" },
  { label: product.name },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.product.name ?? "Produkt") }];
}

async function perform({ api, session, store }: AdminRequest, form: FormData, id: number) {
  switch (form.get("intent")) {
    case "delete":
      if (!deleteConfirmed(form)) {
        return data(conflict("Potwierdź usunięcie produktu.", form), { status: 409 });
      }

      await unwrap(
        api.DELETE("/v1/admin/products/{product}", { params: { path: { product: id } } }),
      );
      return redirectWithFlash(session, "/products", {
        tone: "success",
        message: "Usunięto produkt.",
      });

    case "upload-image": {
      const image = form.get("image");
      const alt = form.get("alt");

      if (!(image instanceof File) || image.size === 0) {
        return data(invalidForm({ image: "Wybierz plik ze zdjęciem." }, form), { status: 422 });
      }

      await uploadImage(api, id, image, typeof alt === "string" ? alt.trim() : "");
      return redirectWithFlash(session, `/products/${id}`, {
        tone: "success",
        message: "Dodano zdjęcie.",
      });
    }

    case "delete-image": {
      const imageId = Number(form.get("image_id"));

      if (!Number.isInteger(imageId) || imageId <= 0) {
        notFound();
      }

      if (!deleteConfirmed(form)) {
        return data(conflict("Potwierdź usunięcie zdjęcia.", form), { status: 409 });
      }

      await deleteImage(api, id, imageId);
      return redirectWithFlash(session, `/products/${id}`, {
        tone: "success",
        message: "Usunięto zdjęcie.",
      });
    }

    default: {
      const parsed = parseProductForm(form);

      if (!parsed.ok) {
        return data(invalidForm(parsed.errors, form), { status: 422 });
      }

      const { data: product } = await unwrap(
        api.PATCH("/v1/admin/products/{product}", {
          params: { path: { product: id } },
          body: parsed.payload,
        }),
      );
      const location = productLocation(product, store?.id ?? null);

      return redirectWithFlash(session, location, {
        tone: "success",
        message:
          location === "/products"
            ? "Zapisano produkt. Nie jest już przypisany do wybranego sklepu."
            : "Zapisano zmiany w produkcie.",
      });
    }
  }
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const form = await request.formData();

  try {
    return await perform(adminOf(context), form, productId(params.id));
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function EditProduct({ loaderData, actionData }: Route.ComponentProps) {
  const { product, categories, stores } = loaderData;
  const status = productStatuses.find((item) => item.value === product.status);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={pageTitleClassName}>{product.name}</h1>
          <Badge tone={status?.tone ?? "neutral"} mark={status?.mark ?? "dot"}>
            {status?.label ?? product.status}
          </Badge>
        </div>
        <span className="text-xs text-ink-2">
          Utworzony {formatDate(product.created_at)} · ostatnia zmiana{" "}
          {formatNumericDateTime(product.updated_at)}
        </span>
      </header>
      <FailureAlert failure={failureFor(actionData, "delete", "delete-image")} />
      <ProductForm
        key={product.updated_at}
        product={product}
        stores={stores}
        categories={categories}
        failure={failureFor(actionData, "save")}
        submitLabel="Zapisz zmiany"
        images={
          <ProductImages
            product={product}
            errors={failureFor(actionData, "upload-image")?.errors ?? {}}
            className="order-2 lg:col-start-1"
          />
        }
        aside={
          <section className="flex flex-col gap-2 border border-[color-mix(in_oklch,var(--err)_40%,transparent)] p-3.5">
            <h2 className="text-[0.8125rem] font-[650] text-err">Usunięcie</h2>
            <p className="text-xs text-ink-2">
              Zamiast usuwać, rozważ status „Zarchiwizowany”. Usunięcie jest nieodwracalne.
            </p>
            <DeleteForm
              label="Usuń produkt"
              confirmation={`Usunąć produkt „${product.name}”?`}
              align="start"
            />
          </section>
        }
      />
    </>
  );
}
