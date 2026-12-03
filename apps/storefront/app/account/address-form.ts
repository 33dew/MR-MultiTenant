import { isApiError } from "@multitenant/api-client";

import {
  type AddressField,
  type AddressValues,
  addressErrors,
  addressFields,
  readAddress,
} from "~/checkout/address";

export interface AddressFailure {
  message: string;
  errors: Partial<Record<AddressField, string>>;
  values: AddressValues;
}

export interface AddressPayload extends AddressValues {
  is_default: boolean;
}

type Parsed = { ok: true; payload: AddressPayload } | { ok: false; failure: AddressFailure };

const INVALID_ADDRESS = "Popraw zaznaczone pola i spróbuj ponownie.";

export function parseAddressForm(form: FormData): Parsed {
  const values = readAddress(form);
  const errors = addressErrors(values);

  return Object.keys(errors).length === 0
    ? { ok: true, payload: { ...values, is_default: form.get("is_default") === "on" } }
    : { ok: false, failure: { message: INVALID_ADDRESS, errors, values } };
}

export function addressFailure(error: unknown, values: AddressValues): AddressFailure | null {
  if (!isApiError(error, 422)) {
    return null;
  }

  const errors: Partial<Record<AddressField, string>> = {};

  for (const field of addressFields) {
    const [message] = error.validationErrors[field] ?? [];

    if (message !== undefined) {
      errors[field] = message;
    }
  }

  const [general] = error.validationErrors.is_default ?? [];

  return { message: general ?? INVALID_ADDRESS, errors, values };
}
