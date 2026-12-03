import { BackLink } from "~/components/back-link";
import { PageHeader } from "~/components/page-header";
import { adminOf, formFailure, redirectWithFlash } from "~/lib/admin.server";
import { pageTitle } from "~/navigation";
import { StoreForm } from "~/stores/store-form";
import { createStore } from "~/stores/store-payload.server";

import type { Route } from "./+types/stores.new";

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

export default function NewStore({ actionData }: Route.ComponentProps) {
  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/stores">Sklepy</BackLink>
      <PageHeader title="Nowy sklep" />
      <StoreForm failure={actionData} submitLabel="Utwórz sklep" />
    </div>
  );
}
