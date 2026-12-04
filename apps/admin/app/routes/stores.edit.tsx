import { data } from "react-router";

import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { panelTitleClassName } from "~/components/panel";
import { adminOf, formFailure, notFound, redirectWithFlash } from "~/lib/admin.server";
import { crumbs } from "~/lib/crumbs";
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
  const primary = adminOf(context).stores.find((store) => store.is_primary);

  return { store: storeIn(context, params.id), primaryStoreName: primary?.name ?? null };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ store }) => [
  { label: store.name },
]);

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
  const { store, primaryStoreName } = loaderData;

  return (
    <>
      <FailureAlert failure={failureFor(actionData, "delete")} />
      <StoreForm
        key={`${store.id}-${store.updated_at}`}
        store={store}
        primaryStoreName={primaryStoreName}
        failure={failureFor(actionData, "save")}
        submitLabel="Zapisz sklep"
        aside={
          <section className="flex flex-col gap-2 border border-[color-mix(in_oklch,var(--err)_40%,transparent)] p-3.5">
            <h2 className={`${panelTitleClassName} text-err`}>Usunięcie</h2>
            <p className="text-xs text-ink-2">
              Zamiast usuwać, możesz wyłączyć sklep polem „Sklep aktywny”. Usunięcie jest
              nieodwracalne.
            </p>
            <DeleteForm
              label="Usuń sklep"
              confirmation={`Usunąć sklep „${store.name}”? Tej operacji nie da się cofnąć.`}
              align="start"
            />
          </section>
        }
      />
    </>
  );
}
