import {
  Badge,
  BrandScope,
  Button,
  Checkbox,
  SelectField,
  StoreLogo,
  storeThemeStyle,
  TextField,
} from "@multitenant/ui";
import { useId, useState } from "react";
import { Form } from "react-router";

import { FailureAlert, FieldMessages, FormSection, SubmitButton } from "~/components/form-parts";
import { type AdminStore, currencies } from "~/lib/admin-data";
import { errorsUnder, type FormFailure } from "~/lib/form-errors";
import { formDefaults } from "~/lib/form-values";

interface DomainRow {
  key: string;
  host: string;
}

function ThemePreview({
  name,
  accent,
  accentDark,
}: {
  name: string;
  accent: string;
  accentDark: string;
}) {
  const theme = {
    accent: accent === "" ? null : accent,
    accentDark: accentDark === "" ? null : accentDark,
  };
  const rejected = accent !== "" && Object.keys(storeThemeStyle(theme)).length === 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["light", "dark"] as const).map((mode) => (
          <BrandScope
            key={mode}
            theme={theme}
            data-theme={mode}
            className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-5 text-ink"
          >
            <p className="text-micro font-medium text-ink-mute uppercase">
              {mode === "light" ? "Tryb jasny" : "Tryb ciemny"}
            </p>
            <StoreLogo name={name === "" ? "Nazwa sklepu" : name} />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" tabIndex={-1}>
                Dodaj do koszyka
              </Button>
              <Badge tone="accent">Nowość</Badge>
            </div>
            <p className="text-body-sm text-accent-text">Link w kolorze akcentu</p>
          </BrandScope>
        ))}
      </div>
      {rejected && (
        <p className="text-caption text-warning">
          Ten kolor nie przejdzie: wymagany format #rrggbb, bez odcieni fioletu. Sklep dostanie
          domyślny akcent.
        </p>
      )}
    </div>
  );
}

export interface StoreFormProps {
  store?: AdminStore;
  failure?: FormFailure;
  submitLabel: string;
}

export function StoreForm({ store, failure, submitLabel }: StoreFormProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const idPrefix = useId();
  const [name, setName] = useState(defaults.text("name", store?.name));
  const [accent, setAccent] = useState(defaults.text("accent", store?.theme.accent));
  const [accentDark, setAccentDark] = useState(
    defaults.text("accent_dark", store?.theme.accent_dark),
  );
  const savedDomains = store?.domains ?? [];
  const hosts = defaults.all(
    "domain_host",
    savedDomains.map((domain) => domain.host),
  );
  const [domains, setDomains] = useState<DomainRow[]>(
    (hosts.length > 0 ? hosts : [""]).map((host, index) => ({ key: `row-${index}`, host })),
  );
  const savedPrimary = Math.max(
    0,
    savedDomains.findIndex((domain) => domain.is_primary),
  );
  const [primaryKey, setPrimaryKey] = useState(
    `row-${defaults.text("primary_domain", savedPrimary)}`,
  );
  const [nextKey, setNextKey] = useState(domains.length);

  const addDomain = () => {
    setDomains((rows) => [...rows, { key: `row-${nextKey}`, host: "" }]);
    setNextKey((key) => key + 1);
  };

  const removeDomain = (key: string) => {
    const remaining = domains.filter((row) => row.key !== key);
    setDomains(remaining);

    if (key === primaryKey && remaining[0] !== undefined) {
      setPrimaryKey(remaining[0].key);
    }
  };

  return (
    <Form method="post" className="flex flex-col gap-8">
      <FailureAlert failure={failure} />

      <FormSection title="Podstawowe dane" description="Nazwa i identyfikatory sklepu.">
        <TextField
          label="Nazwa"
          name="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Slug"
            name="slug"
            required
            defaultValue={defaults.text("slug", store?.slug)}
            hint="Małe litery, cyfry i myślniki."
            error={errors.slug}
          />
          <TextField
            label="Prefiks numeru zamówienia"
            name="order_number_prefix"
            required
            defaultValue={defaults.text("order_number_prefix", store?.order_number_prefix)}
            hint="2–16 wielkich liter lub cyfr, np. AUTO."
            error={errors.order_number_prefix}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Waluta"
            name="currency"
            defaultValue={defaults.text("currency", store?.currency ?? "PLN")}
            error={errors.currency}
          >
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Język (locale)"
            name="locale"
            defaultValue={defaults.text("locale", store?.locale ?? "pl")}
            hint="Np. pl albo en-GB."
            error={errors.locale}
          />
        </div>
        <div className="flex flex-col gap-3">
          <Checkbox
            name="is_active"
            label="Sklep aktywny"
            defaultChecked={defaults.checked("is_active", store?.is_active ?? true)}
          />
          <Checkbox
            name="is_primary"
            label="Sklep główny"
            defaultChecked={defaults.checked("is_primary", store?.is_primary ?? false)}
          />
          <FieldMessages
            messages={[errors.is_active, errors.is_primary].filter((m) => m !== undefined)}
          />
        </div>
      </FormSection>

      <FormSection
        title="Domeny"
        description="Hosty, pod którymi działa sklep. Dokładnie jedna domena jest główna."
      >
        <ul className="flex flex-col gap-3">
          {domains.map((row, index) => (
            <li key={row.key} className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <TextField
                label={`Domena ${index + 1}`}
                name="domain_host"
                required
                value={row.host}
                placeholder="sklep.example.com"
                onChange={(event) =>
                  setDomains((rows) =>
                    rows.map((item) =>
                      item.key === row.key ? { ...item, host: event.target.value } : item,
                    ),
                  )
                }
                error={errors[`domains.${index}.host`]}
                className="flex-1"
              />
              <div className="flex h-10 items-center gap-4 sm:mt-6.5">
                <Checkbox
                  type="radio"
                  name="primary_domain"
                  value={String(index)}
                  checked={row.key === primaryKey}
                  onChange={() => setPrimaryKey(row.key)}
                  label="Główna"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={domains.length === 1}
                  onClick={() => removeDomain(row.key)}
                  aria-label={`Usuń domenę ${index + 1}`}
                >
                  Usuń
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <FieldMessages messages={errorsUnder(errors, "domains", /^domains\.\d+\.host$/)} />
        <Button variant="secondary" size="sm" className="self-start" onClick={addDomain}>
          Dodaj domenę
        </Button>
      </FormSection>

      <FormSection
        title="Motyw"
        description="Kolor akcentu w formacie #rrggbb. Puste pole oznacza domyślny pomarańczowy."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id={`${idPrefix}-accent`}
            label="Akcent"
            name="accent"
            value={accent}
            placeholder="#c2410c"
            onChange={(event) => setAccent(event.target.value.trim())}
            error={errors["theme.accent"]}
            className="font-mono"
          />
          <TextField
            id={`${idPrefix}-accent-dark`}
            label="Akcent w trybie ciemnym"
            name="accent_dark"
            value={accentDark}
            placeholder="Wyliczany automatycznie"
            onChange={(event) => setAccentDark(event.target.value.trim())}
            error={errors["theme.accent_dark"]}
            className="font-mono"
          />
        </div>
        <ThemePreview name={name} accent={accent} accentDark={accentDark} />
      </FormSection>

      <div className="flex justify-end border-hairline border-t pt-6">
        <SubmitButton intent="save" pendingLabel="Zapisywanie…">
          {submitLabel}
        </SubmitButton>
      </div>
    </Form>
  );
}
