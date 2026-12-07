import type { Schemas } from "@multitenant/api-client";
import {
  buttonClassName,
  Checkbox,
  DEFAULT_TITLE_TEMPLATE,
  Field,
  formatPageTitle,
  Textarea,
  TextareaField,
  TextField,
} from "@multitenant/ui";
import { useRef } from "react";
import { Form, Link } from "react-router";

import { FailureAlert, FieldMessages, FormSection, SubmitButton } from "~/components/form-parts";
import { errorsUnder, type FormFailure } from "~/lib/form-errors";
import { formDefaults } from "~/lib/form-values";
import { MAX_SOCIAL_LINKS } from "~/lib/forms";
import { LengthCounter, SearchPreview, useFormFields } from "~/seo/search-fields";
import { DESCRIPTION_LIMIT, previewUrl, squish } from "~/seo/search-preview";

import { SharingImageField } from "./sharing-image-field";

type StoreSeo = Schemas["StoreSeoResource"];

export interface StoreSeoFormProps {
  store: { id: number; name: string; logoUrl: string | null; host: string | null };
  seo: StoreSeo;
  failure?: FormFailure;
}

const SAMPLE_TITLE = "Nazwa produktu";

export function StoreSeoForm({ store, seo, failure }: StoreSeoFormProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const organization = seo.organization;
  const anchor = useRef<HTMLDivElement>(null);
  const live = useFormFields(anchor, {
    title_template: defaults.text("title_template", seo.title_template),
    meta_description: defaults.text("meta_description", seo.meta_description),
  });
  const template = squish(live.title_template) === "" ? null : live.title_template;
  const organizationField = (
    name: Exclude<keyof StoreSeo["organization"], "social_links">,
    formName: string = name,
  ) => ({
    name: formName,
    defaultValue: defaults.text(formName, organization[name]),
    error: errors[`organization.${name}`],
  });

  return (
    <Form method="post" className="flex flex-col gap-4.5">
      <FailureAlert failure={failure} />
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-[650]">{store.name} · wyszukiwarki i AI</h2>
        <Link to={`/stores/${store.id}`} className="text-xs">
          Wróć do ustawień sklepu
        </Link>
      </header>

      <div className="grid items-start gap-4.5 lg:grid-cols-2">
        <FormSection
          title="Wyszukiwarki"
          description="Domyślne wartości dla stron, które nie mają własnych."
        >
          <div ref={anchor} className="flex flex-col gap-3.5">
            <Checkbox
              name="is_indexable"
              defaultChecked={defaults.checked("is_indexable", seo.is_indexable)}
              label={
                <span className="flex flex-col">
                  Pokazuj sklep w wyszukiwarkach
                  <span className="text-xs text-ink-2">
                    Po wyłączeniu strony dostaną noindex, a mapa strony i llms.txt znikną. Roboty
                    nadal mogą wejść na strony, żeby zobaczyć noindex i usunąć je z wyników.
                  </span>
                </span>
              }
            />
            <FieldMessages messages={errorsUnder(errors, "is_indexable")} />
            <SearchPreview
              url={previewUrl(store.host, "/")}
              title={store.name}
              description={squish(live.meta_description)}
            />
            <TextField
              label="Szablon tytułu"
              optional="(opcjonalnie)"
              name="title_template"
              maxLength={120}
              defaultValue={defaults.text("title_template", seo.title_template)}
              placeholder={DEFAULT_TITLE_TEMPLATE}
              hint={`{title} to tytuł strony, {store} to nazwa sklepu. Np.: ${formatPageTitle(template, SAMPLE_TITLE, store.name)}`}
              error={errors.title_template}
              inputClassName="mono"
            />
            <Field
              label="Opis sklepu"
              optional="(opcjonalnie)"
              hint="Strona główna i strony bez własnego opisu. Także pierwsze zdanie llms.txt."
              error={errors.meta_description}
              aside={
                <LengthCounter
                  length={squish(live.meta_description).length}
                  limit={DESCRIPTION_LIMIT}
                />
              }
            >
              {(control) => (
                <Textarea
                  {...control}
                  name="meta_description"
                  rows={3}
                  maxLength={500}
                  defaultValue={defaults.text("meta_description", seo.meta_description)}
                />
              )}
            </Field>
            <SharingImageField
              storeName={store.name}
              initial={seo.og_image}
              hasLogo={store.logoUrl !== null}
              error={errors.og_image_media_id}
            />
          </div>
        </FormSection>

        <FormSection
          title="Dane firmy"
          description="Trafiają do danych strukturalnych (Organization), z których korzystają wyszukiwarki i asystenci AI."
        >
          <div className="grid gap-3.5 sm:grid-cols-6">
            <TextField
              label="Nazwa firmy"
              maxLength={255}
              placeholder={store.name}
              className="sm:col-span-4"
              {...organizationField("name", "organization_name")}
            />
            <TextField
              label="NIP"
              inputMode="numeric"
              maxLength={32}
              className="sm:col-span-2"
              inputClassName="mono"
              {...organizationField("vat_id")}
            />
            <TextField
              label="Ulica i numer"
              maxLength={255}
              className="sm:col-span-6"
              {...organizationField("street_address")}
            />
            <TextField
              label="Kod pocztowy"
              maxLength={16}
              className="sm:col-span-2"
              inputClassName="mono"
              {...organizationField("postal_code")}
            />
            <TextField
              label="Miasto"
              maxLength={120}
              className="sm:col-span-3"
              {...organizationField("city")}
            />
            <TextField
              label="Kraj"
              maxLength={2}
              placeholder="PL"
              className="sm:col-span-1"
              inputClassName="mono uppercase"
              {...organizationField("country_code")}
            />
            <TextField
              label="E-mail"
              type="email"
              maxLength={255}
              className="sm:col-span-3"
              {...organizationField("email")}
            />
            <TextField
              label="Telefon"
              type="tel"
              maxLength={32}
              className="sm:col-span-3"
              {...organizationField("phone")}
            />
            <TextareaField
              label="Profile w mediach społecznościowych"
              optional="(opcjonalnie)"
              name="social_links"
              rows={3}
              defaultValue={defaults.text("social_links", organization.social_links.join("\n"))}
              hint={`Jeden adres https:// w wierszu, najwyżej ${MAX_SOCIAL_LINKS}.`}
              error={errorsUnder(errors, "organization.social_links")[0]}
              className="sm:col-span-6"
            />
          </div>
        </FormSection>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5">
        <Link
          to={`/stores/${store.id}`}
          className={buttonClassName({ variant: "ghost", size: "sm" })}
        >
          Anuluj
        </Link>
        <SubmitButton intent="save" pendingLabel="Zapisywanie…" size="sm">
          Zapisz ustawienia SEO
        </SubmitButton>
      </div>
    </Form>
  );
}
