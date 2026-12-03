import { ApiError, ApiUnavailableError, unwrap } from "@multitenant/api-client";
import { Alert, Button, buttonClassName, Card, CardTitle, Checkbox } from "@multitenant/ui";
import { data, Form, Link, redirect, useNavigation } from "react-router";

import { addressFailure, parseAddressForm } from "~/account/address-form";
import { fetchAddresses } from "~/account/addresses.server";
import { pageMeta } from "~/catalogue/meta";
import { AddressCard } from "~/components/address-card";
import { AddressFields } from "~/components/address-fields";
import { EmptyState } from "~/components/empty-state";
import { ACCOUNT_ADDRESSES_PATH } from "~/orders/orders";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/account-addresses";

const ADDRESS_UNAVAILABLE = "Nie udało się zapisać zmian. Spróbuj ponownie za chwilę.";

export async function loader({ context, request }: Route.LoaderArgs) {
  return { addresses: await fetchAddresses(storefrontOf(context).api, request.signal) };
}

function addressId(form: FormData): number | null {
  const value = form.get("address_id");

  return typeof value === "string" && /^\d{1,10}$/.test(value) ? Number(value) : null;
}

export async function action({ request, context }: Route.ActionArgs) {
  const { api, flash } = storefrontOf(context);
  const form = await request.formData();
  const intent = form.get("intent");
  const id = addressId(form);

  try {
    if (intent === "delete" && id !== null) {
      await orSignedOut(
        unwrap(
          api.DELETE("/v1/me/addresses/{address}", {
            params: { path: { address: id } },
            signal: request.signal,
          }),
        ),
      );
      flash({ tone: "success", message: "Usunięto adres." });

      return redirect(ACCOUNT_ADDRESSES_PATH);
    }

    if (intent === "default" && id !== null) {
      await orSignedOut(
        unwrap(
          api.PATCH("/v1/me/addresses/{address}", {
            params: { path: { address: id } },
            body: { is_default: true },
            signal: request.signal,
          }),
        ),
      );
      flash({ tone: "success", message: "Ustawiono adres domyślny." });

      return redirect(ACCOUNT_ADDRESSES_PATH);
    }
  } catch (error) {
    if (error instanceof ApiError || error instanceof ApiUnavailableError) {
      flash({
        tone: "danger",
        message:
          error instanceof ApiError && error.status === 422 ? error.message : ADDRESS_UNAVAILABLE,
      });

      return redirect(ACCOUNT_ADDRESSES_PATH);
    }

    throw error;
  }

  if (intent !== "create") {
    throw data(null, { status: 400, statusText: "Bad Request" });
  }

  const parsed = parseAddressForm(form);

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  try {
    await orSignedOut(
      unwrap(api.POST("/v1/me/addresses", { body: parsed.payload, signal: request.signal })),
    );
  } catch (error) {
    const failure = addressFailure(error, parsed.payload);

    if (failure !== null) {
      return data(failure, { status: 422 });
    }

    throw error;
  }

  flash({ tone: "success", message: "Dodano adres." });

  return redirect(ACCOUNT_ADDRESSES_PATH);
}

function newestAddressId(addresses: readonly { id: number }[]): number {
  return addresses.reduce((newest, { id }) => Math.max(newest, id), 0);
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Adresy", noindex: true });
}

export default function AccountAddresses({ loaderData, actionData }: Route.ComponentProps) {
  const { addresses } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state !== "idle" && navigation.formAction === ACCOUNT_ADDRESSES_PATH;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="addresses-heading" className="flex flex-col gap-4">
        <h2 id="addresses-heading" className="text-heading-md">
          Adresy
        </h2>
        {addresses.length === 0 ? (
          <EmptyState title="Nie masz zapisanych adresów">
            Dodaj adres poniżej albo zapisz go przy najbliższym zamówieniu.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addresses.map((address) => (
              <li key={address.id}>
                <AddressCard
                  address={address}
                  actions={
                    <>
                      <Link
                        to={`${ACCOUNT_ADDRESSES_PATH}/${address.id}`}
                        className={buttonClassName({ variant: "secondary", size: "sm" })}
                        aria-label={`Edytuj adres: ${address.full_name}`}
                      >
                        Edytuj
                      </Link>
                      {!address.is_default && (
                        <Form method="post" action={ACCOUNT_ADDRESSES_PATH}>
                          <input type="hidden" name="address_id" value={address.id} />
                          <Button
                            type="submit"
                            name="intent"
                            value="default"
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            aria-label={`Ustaw jako domyślny adres: ${address.full_name}`}
                          >
                            Ustaw jako domyślny
                          </Button>
                        </Form>
                      )}
                      <Form
                        method="post"
                        action={ACCOUNT_ADDRESSES_PATH}
                        onSubmit={(event) => {
                          if (
                            !window.confirm(
                              `Usunąć adres „${address.full_name}, ${address.street}”?`,
                            )
                          ) {
                            event.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="address_id" value={address.id} />
                        <Button
                          type="submit"
                          name="intent"
                          value="delete"
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          aria-label={`Usuń adres: ${address.full_name}`}
                        >
                          Usuń
                        </Button>
                      </Form>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      <Card padding="lg" className="flex flex-col gap-6">
        <CardTitle>Nowy adres</CardTitle>
        {actionData !== undefined && <Alert tone="danger">{actionData.message}</Alert>}
        <Form
          key={newestAddressId(addresses)}
          method="post"
          action={ACCOUNT_ADDRESSES_PATH}
          noValidate
          className="flex flex-col gap-5"
        >
          <input type="hidden" name="intent" value="create" />
          <AddressFields values={actionData?.values} errors={actionData?.errors} />
          {addresses.length > 0 && <Checkbox name="is_default" label="Ustaw jako adres domyślny" />}
          <Button type="submit" disabled={busy} className="sm:self-start">
            {busy ? "Zapisywanie…" : "Dodaj adres"}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
