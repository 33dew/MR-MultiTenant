import type { Schemas } from "@multitenant/api-client";

export type SavedAddress = Schemas["AddressResource"];
export type ShippingAddress = Schemas["ShippingAddressResource"];

export const addressFields = [
  "full_name",
  "street",
  "city",
  "postal_code",
  "country_code",
] as const;

export type AddressField = (typeof addressFields)[number];
export type AddressValues = Record<AddressField, string>;

export const countries: ReadonlyArray<{ code: string; name: string }> = [
  { code: "PL", name: "Polska" },
  { code: "CZ", name: "Czechy" },
  { code: "DE", name: "Niemcy" },
  { code: "LT", name: "Litwa" },
  { code: "SK", name: "Słowacja" },
];

const limits: Record<AddressField, number> = {
  full_name: 255,
  street: 255,
  city: 100,
  postal_code: 16,
  country_code: 2,
};

const labels: Record<AddressField, string> = {
  full_name: "imię i nazwisko",
  street: "ulicę i numer",
  city: "miejscowość",
  postal_code: "kod pocztowy",
  country_code: "kraj",
};

const POLISH_POSTAL_CODE = /^\d{2}-\d{3}$/;

export function countryName(code: string): string {
  return countries.find((country) => country.code === code)?.name ?? code;
}

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value.trim() : "";
}

export function readAddress(form: FormData, prefix = ""): AddressValues {
  return {
    full_name: text(form, `${prefix}full_name`),
    street: text(form, `${prefix}street`),
    city: text(form, `${prefix}city`),
    postal_code: text(form, `${prefix}postal_code`),
    country_code: text(form, `${prefix}country_code`).toUpperCase() || "PL",
  };
}

export function addressErrors(address: AddressValues): Partial<Record<AddressField, string>> {
  const errors: Partial<Record<AddressField, string>> = {};

  for (const field of addressFields) {
    const value = address[field];

    if (value === "") {
      errors[field] = `Podaj ${labels[field]}.`;
    } else if (value.length > limits[field]) {
      errors[field] = `To pole może mieć najwyżej ${limits[field]} znaków.`;
    }
  }

  if (errors.country_code === undefined && !/^[A-Z]{2}$/.test(address.country_code)) {
    errors.country_code = "Wybierz kraj z listy.";
  }

  if (
    errors.postal_code === undefined &&
    address.country_code === "PL" &&
    !POLISH_POSTAL_CODE.test(address.postal_code)
  ) {
    errors.postal_code = "Podaj kod pocztowy w formacie 00-000.";
  }

  return errors;
}

export function addressLines(
  address: Pick<ShippingAddress, AddressField> & { phone?: string | null },
): string[] {
  return [
    address.full_name,
    address.street,
    `${address.postal_code} ${address.city}`,
    countryName(address.country_code),
    ...(address.phone === null || address.phone === undefined || address.phone === ""
      ? []
      : [`tel. ${address.phone}`]),
  ];
}
