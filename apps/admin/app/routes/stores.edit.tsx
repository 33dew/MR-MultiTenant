import { data } from "react-router";

import { BackLink } from "~/components/back-link";
import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import { adminOf, formFailure, notFound, redirectWithFlash } from "~/lib/admin.server";
import { conflict, failureFor } from "~/lib/form-errors";
import { deleteConfirmed } from "~/lib/forms";
import { pageTitle } from "~/navigation";
import { StoreForm } from "~/stores/store-form";
import { deleteStore, updateStore } from "~/stores/store-payload.server";

import type { Route } from "./+types/stores.edit";

function storeIn(context: Route.LoaderArgs["context"], id: string) {
  const store = adminOf(context).stores.find((item) => String(item.id) === id);

  return store ?? notFound();
}

export function loader({ context, params }: Route.LoaderArgs) {
  return { store: storeIn(context, params.id) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.store.name ?? "Sklep") }];
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const { api, session } = adminOf(context);
  const store = storeIn(context, params.id);
  const form = await request.formData();

  try {
    if (form.get("intent") === "delete") {
      if (!deleteConfirmed(form)) {
        return data(conflict("Potwierdź usunięcie sklepu.", form), { status: 409 });
      }

      await deleteStore(api, store.id);

      return redirectWithFlash(session, "/stores", {
        tone: "success",
        message: `Usunięto sklep „${store.name}”.`,
      });
    }

    const updated = await updateStore(api, store.id, form);

    return redirectWithFlash(session, `/stores/${updated.id}`, {
      tone: "success",
      message: "Zapisano zmiany w sklepie.",
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function EditStore({ loaderData, actionData }: Route.ComponentProps) {
  const { store } = loaderData;

  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/stores">Sklepy</BackLink>
      <PageHeader
        title={store.name}
        actions={
          <DeleteForm
            label="Usuń sklep"
            confirmation={`Usunąć sklep „${store.name}”? Tej operacji nie da się cofnąć.`}
          />
        }
      />
      <FailureAlert failure={failureFor(actionData, "delete")} />
      <StoreForm
        key={store.updated_at}
        store={store}
        failure={failureFor(actionData, "save")}
        submitLabel="Zapisz zmiany"
      />
    </div>
  );
}
