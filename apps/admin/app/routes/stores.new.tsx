import { adminOf, formFailure, redirectWithFlash } from "~/lib/admin.server";
import { trail } from "~/lib/crumbs";
import { pageTitle } from "~/navigation";
import { StoreForm } from "~/stores/store-form";
import { createStore } from "~/stores/store-payload.server";

import type { Route } from "./+types/stores.new";

export const handle = trail({ label: "Nowy sklep" });

export function loader({ context }: Route.LoaderArgs) {
  const primary = adminOf(context).stores.find((store) => store.is_primary);

  return { primaryStoreName: primary?.name ?? null };
}

export function meta() {
  return [{ title: pageTitle("Nowy sklep") }];
}

export async function action({ request, context }: Route.ActionArgs) {
  const { api, session } = adminOf(context);
  const form = await request.formData();

  try {
    const store = await createStore(api, form);

    return redirectWithFlash(session, `/stores/${store.id}`, {
      tone: "success",
      message: `Utworzono sklep „${store.name}”.`,
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function NewStore({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <StoreForm
      failure={actionData}
      primaryStoreName={loaderData.primaryStoreName}
      submitLabel="Utwórz sklep"
    />
  );
}
