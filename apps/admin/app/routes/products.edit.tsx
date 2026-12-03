import { unwrap } from "@multitenant/api-client";
import { data } from "react-router";

import { BackLink } from "~/components/back-link";
import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import {
  type AdminRequest,
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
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

  return { product, categories, stores: stores.map(({ id, name }) => ({ id, name })) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.product.name ?? "Produkt") }];
}

async function handle({ api, session, store }: AdminRequest, form: FormData, id: number) {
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
    return await handle(adminOf(context), form, productId(params.id));
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function EditProduct({ loaderData, actionData }: Route.ComponentProps) {
  const { product, categories, stores } = loaderData;

  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/products">Produkty</BackLink>
      <PageHeader
        title={product.name}
        description={`SKU ${product.sku}`}
        actions={
          <DeleteForm label="Usuń produkt" confirmation={`Usunąć produkt „${product.name}”?`} />
        }
      />
      <FailureAlert failure={failureFor(actionData, "delete", "delete-image")} />
      <ProductImages
        product={product}
        errors={failureFor(actionData, "upload-image")?.errors ?? {}}
      />
      <ProductForm
        key={product.updated_at}
        product={product}
        stores={stores}
        categories={categories}
        failure={failureFor(actionData, "save")}
        submitLabel="Zapisz zmiany"
      />
    </div>
  );
}
