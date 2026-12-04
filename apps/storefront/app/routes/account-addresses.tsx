import { ApiError, ApiUnavailableError, unwrap } from "@multitenant/api-client";
import {
  Alert,
  Button,
  buttonClassName,
  Checkbox,
  EmptyState,
  PlusIcon,
  UiLink,
} from "@multitenant/ui";
import { data, Form, redirect, useNavigation } from "react-router";

import { addressFailure, parseAddressForm } from "~/account/address-form";
import { fetchAddresses } from "~/account/addresses.server";
import { pageMeta } from "~/catalogue/meta";
import { AddressCard } from "~/components/address-card";
import { AddressFields } from "~/components/address-fields";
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
  return pageMeta(matches[0].loaderData?.store.name, { title: "Książka adresowa", noindex: true });
}

const NEW_ADDRESS_ID = "nowy-adres";

export default function AccountAddresses({ loaderData, actionData }: Route.ComponentProps) {
  const { addresses } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state !== "idle" && navigation.formAction === ACCOUNT_ADDRESSES_PATH;

  return (
    <>
      <section aria-labelledby="addresses-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="addresses-heading" className="heading text-h3">
            Książka adresowa
          </h2>
          {addresses.length > 0 && (
            <UiLink
              href={`#${NEW_ADDRESS_ID}`}
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              <PlusIcon />
              Dodaj adres
            </UiLink>
          )}
        </div>
        {addresses.length === 0 ? (
          <EmptyState title="Nie masz zapisanych adresów" titleAs="h3">
            Dodaj adres poniżej albo zapisz go przy najbliższym zamówieniu.
          </EmptyState>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] border-t border-l border-line p-0">
            {addresses.map((address) => (
              <li key={address.id}>
                <AddressCard
                  address={address}
                  actions={
                    <>
                      <UiLink
                        href={`${ACCOUNT_ADDRESSES_PATH}/${address.id}`}
                        className={buttonClassName({ variant: "ghost", size: "sm" })}
                        aria-label={`Edytuj adres: ${address.full_name}`}
                      >
                        Edytuj
                      </UiLink>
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
      <section
        id={NEW_ADDRESS_ID}
        aria-labelledby="new-address-heading"
        className="flex max-w-2xl scroll-mt-6 flex-col gap-5"
      >
        <h2 id="new-address-heading" className="heading text-h3">
          Nowy adres
        </h2>
        {actionData !== undefined && (
          <Alert tone="danger" title="Nie zapisaliśmy adresu">
            {actionData.message}
          </Alert>
        )}
        <Form
          key={newestAddressId(addresses)}
          method="post"
          action={ACCOUNT_ADDRESSES_PATH}
          noValidate
          className="flex flex-col gap-5"
        >
          <input type="hidden" name="intent" value="create" />
          <AddressFields
            idPrefix="new-address"
            values={actionData?.values}
            errors={actionData?.errors}
          />
          {addresses.length > 0 && <Checkbox name="is_default" label="Ustaw jako adres domyślny" />}
          <Button type="submit" disabled={busy} className="sm:self-start">
            {busy ? "Zapisywanie…" : "Dodaj adres"}
          </Button>
        </Form>
      </section>
    </>
  );
}
