import { buttonClassName, cx } from "@multitenant/ui";
import { data, Link } from "react-router";

import { DeleteForm, FailureAlert } from "~/components/form-parts";
import { panelTitleClassName } from "~/components/panel";
import { adminOf, formFailure, redirectWithFlash } from "~/lib/admin.server";
import { crumbs } from "~/lib/crumbs";
import { conflict, failureFor } from "~/lib/form-errors";
import { deleteConfirmed } from "~/lib/forms";
import { pageTitle } from "~/navigation";
import { StoreForm } from "~/stores/store-form";
import { deleteStore, updateStore } from "~/stores/store-payload.server";
import { storeById } from "~/stores/stores.server";

import type { Route } from "./+types/stores.edit";

export function loader({ context, params }: Route.LoaderArgs) {
  const primary = adminOf(context).stores.find((store) => store.is_primary);

  return {
    store: storeById(adminOf(context).stores, params.id),
    primaryStoreName: primary?.name ?? null,
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ store }) => [
  { label: store.name },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.store.name ?? "Sklep") }];
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const { api, session } = adminOf(context);
  const store = storeById(adminOf(context).stores, params.id);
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
          <div className="flex flex-col gap-4.5">
            <section className="flex flex-col gap-2 border border-line bg-surface p-3.5">
              <h2 className={panelTitleClassName}>Wyszukiwarki i AI</h2>
              <p className="text-xs text-ink-2">
                Szablon tytułu, opis sklepu, obraz do udostępnień, dane firmy i indeksowanie.
              </p>
              <Link
                to={`/stores/${store.id}/seo`}
                className={cx(buttonClassName({ variant: "secondary", size: "sm" }), "self-start")}
              >
                Ustawienia SEO
              </Link>
            </section>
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
          </div>
        }
      />
    </>
  );
}
