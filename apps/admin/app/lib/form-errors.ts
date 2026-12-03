import { ApiError, type ValidationErrors } from "@multitenant/api-client";

import { type FormValues, formValues } from "./form-values";

export type FieldErrors = Record<string, string>;

export interface FormFailure {
  status: 409 | 422;
  message: string;
  errors: FieldErrors;
  intent?: string;
  values?: FormValues;
}

const INVALID_FORM = "Popraw zaznaczone pola i spróbuj ponownie.";

const conflictMessages: Record<string, string> = {
  "The primary store cannot be deleted. Make another store primary first.":
    "Nie można usunąć sklepu głównego. Najpierw ustaw inny sklep jako główny.",
  "The primary store cannot be demoted. Make another store primary instead.":
    "Sklep główny nie może stracić tego statusu. Ustaw jako główny inny sklep.",
  "The primary store must be active.": "Sklep główny musi być aktywny.",
  "The category has subcategories. Move or delete them first.":
    "Kategoria ma podkategorie. Najpierw je przenieś albo usuń.",
};

export function fieldErrors(errors: ValidationErrors): FieldErrors {
  const fields: FieldErrors = {};

  for (const [field, [message]] of Object.entries(errors)) {
    if (message !== undefined) {
      fields[field] = message;
    }
  }

  return fields;
}

export function errorsUnder(
  errors: FieldErrors | undefined,
  prefix: string,
  except?: RegExp,
): string[] {
  return Object.entries(errors ?? {})
    .filter(([field]) => field === prefix || field.startsWith(`${prefix}.`))
    .filter(([field]) => except === undefined || !except.test(field))
    .map(([, message]) => message);
}

function withValues(failure: FormFailure, values: FormData | undefined): FormFailure {
  if (values === undefined) {
    return failure;
  }

  const intent = values.get("intent");

  return {
    ...failure,
    ...(typeof intent === "string" && intent !== "" ? { intent } : {}),
    values: formValues(values),
  };
}

export function failureFor(
  failure: FormFailure | undefined,
  ...intents: readonly string[]
): FormFailure | undefined {
  return failure !== undefined && intents.includes(failure.intent ?? "save") ? failure : undefined;
}

export function toFormFailure(error: unknown, values?: FormData): FormFailure | null {
  if (!(error instanceof ApiError)) {
    return null;
  }

  if (error.status === 422) {
    return withValues(
      { status: 422, message: INVALID_FORM, errors: fieldErrors(error.validationErrors) },
      values,
    );
  }

  if (error.status === 409) {
    return withValues(
      { status: 409, message: conflictMessages[error.message] ?? error.message, errors: {} },
      values,
    );
  }

  return null;
}

export function invalidForm(errors: FieldErrors, values?: FormData): FormFailure {
  return withValues({ status: 422, message: INVALID_FORM, errors }, values);
}

export function conflict(message: string, values?: FormData): FormFailure {
  return withValues({ status: 409, message, errors: {} }, values);
}
