import { SelectField, TextField } from "@multitenant/ui";

import { type AddressField, type AddressValues, countries } from "~/checkout/address";

export interface AddressFieldsProps {
  values?: Partial<AddressValues>;
  errors?: Partial<Record<AddressField, string>>;
  required?: boolean;
  idPrefix?: string;
}

export function AddressFields({
  values = {},
  errors = {},
  required = true,
  idPrefix,
}: AddressFieldsProps) {
  const id = (field: AddressField) => (idPrefix === undefined ? undefined : `${idPrefix}-${field}`);

  return (
    <div className="grid gap-4 sm:grid-cols-6">
      <TextField
        label="Imię i nazwisko"
        id={id("full_name")}
        name="full_name"
        autoComplete="shipping name"
        required={required}
        maxLength={255}
        defaultValue={values.full_name}
        error={errors.full_name}
        className="sm:col-span-6"
      />
      <TextField
        label="Ulica i numer"
        id={id("street")}
        name="street"
        autoComplete="shipping street-address"
        required={required}
        maxLength={255}
        defaultValue={values.street}
        error={errors.street}
        className="sm:col-span-6"
      />
      <TextField
        label="Kod pocztowy"
        id={id("postal_code")}
        name="postal_code"
        autoComplete="shipping postal-code"
        required={required}
        maxLength={16}
        placeholder="00-000"
        defaultValue={values.postal_code}
        error={errors.postal_code}
        className="sm:col-span-2"
      />
      <TextField
        label="Miejscowość"
        id={id("city")}
        name="city"
        autoComplete="shipping address-level2"
        required={required}
        maxLength={100}
        defaultValue={values.city}
        error={errors.city}
        className="sm:col-span-4"
      />
      <SelectField
        label="Kraj"
        id={id("country_code")}
        name="country_code"
        autoComplete="shipping country"
        defaultValue={values.country_code ?? "PL"}
        error={errors.country_code}
        className="sm:col-span-6"
      >
        {countries.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
