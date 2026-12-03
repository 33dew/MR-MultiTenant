import { unwrap } from "@multitenant/api-client";
import { Alert, Button, Card, CardTitle, Checkbox } from "@multitenant/ui";
import { data, Form, Link, redirect, useNavigation } from "react-router";

import { addressFailure, parseAddressForm } from "~/account/address-form";
import { fetchAddress } from "~/account/addresses.server";
import { pageMeta } from "~/catalogue/meta";
import { AddressFields } from "~/components/address-fields";
import { ACCOUNT_ADDRESSES_PATH } from "~/orders/orders";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/account-address";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  return { address: await fetchAddress(storefrontOf(context).api, params.id, request.signal) };
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const { api, flash } = storefrontOf(context);
  const address = await fetchAddress(api, params.id, request.signal);
  const parsed = parseAddressForm(await request.formData());

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  const { is_default, ...fields } = parsed.payload;

  try {
    await orSignedOut(
      unwrap(
        api.PATCH("/v1/me/addresses/{address}", {
          params: { path: { address: address.id } },
          body: address.is_default || !is_default ? fields : { ...fields, is_default },
          signal: request.signal,
        }),
      ),
    );
  } catch (error) {
    const failure = addressFailure(error, fields);

    if (failure !== null) {
      return data(failure, { status: 422 });
    }

    throw error;
  }

  flash({ tone: "success", message: "Zapisano adres." });

  return redirect(ACCOUNT_ADDRESSES_PATH);
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Edycja adresu", noindex: true });
}

export default function AccountAddress({ loaderData, actionData }: Route.ComponentProps) {
  const { address } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state === "submitting";

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={ACCOUNT_ADDRESSES_PATH}
        className="self-start text-body-sm text-accent-text underline-offset-4 hover:underline"
      >
        ← Wszystkie adresy
      </Link>
      <Card padding="lg" className="flex flex-col gap-6">
        <CardTitle>Edycja adresu</CardTitle>
        {actionData !== undefined && <Alert tone="danger">{actionData.message}</Alert>}
        <Form method="post" noValidate className="flex flex-col gap-5">
          <AddressFields values={actionData?.values ?? address} errors={actionData?.errors} />
          {address.is_default ? (
            <p className="text-body-sm text-ink-mute">
              To Twój adres domyślny. Aby to zmienić, ustaw jako domyślny inny adres.
            </p>
          ) : (
            <Checkbox name="is_default" label="Ustaw jako adres domyślny" />
          )}
          <Button type="submit" disabled={busy} className="sm:self-start">
            {busy ? "Zapisywanie…" : "Zapisz adres"}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
