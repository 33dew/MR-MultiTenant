import {
  Button,
  Checkbox,
  CloseIcon,
  Input,
  PlusIcon,
  SelectField,
  storePreset,
  TextField,
} from "@multitenant/ui";
import { type ReactNode, useState } from "react";
import { Form } from "react-router";

import { FailureAlert, FieldMessages, SubmitButton } from "~/components/form-parts";
import { panelTitleClassName } from "~/components/panel";
import { type AdminStore, currencies } from "~/lib/admin-data";
import { errorsUnder, type FormFailure, undismissedFailure } from "~/lib/form-errors";
import { formDefaults } from "~/lib/form-values";

import { ThemeEditor, type ThemeValues } from "./theme-editor";

interface DomainRow {
  key: string;
  host: string;
}

export interface StoreFormProps {
  store?: AdminStore;
  failure?: FormFailure;
  submitLabel: string;
  primaryStoreName: string | null;
  aside?: ReactNode;
}

interface StoreFormBodyProps extends StoreFormProps {
  onReset: () => void;
}

function StoreFormBody({
  store,
  failure,
  submitLabel,
  primaryStoreName,
  aside,
  onReset,
}: StoreFormBodyProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const [name, setName] = useState(defaults.text("name", store?.name));
  const [theme, setTheme] = useState<ThemeValues>({
    preset: storePreset(defaults.text("preset", store?.theme.preset)),
    accent: defaults.text("accent", store?.theme.accent),
    accentDark: defaults.text("accent_dark", store?.theme.accent_dark),
  });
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
  const settingsTitle = name === "" ? "Nowy sklep" : name;
  const otherPrimary =
    primaryStoreName !== null && primaryStoreName !== store?.name ? primaryStoreName : null;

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
    <div className="flex flex-col gap-4">
      <FailureAlert failure={failure} />

      <div className="grid items-start gap-4.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr]">
        <Form method="post" className="contents">
          <fieldset className="flex min-w-0 flex-col gap-3.5 border border-line bg-surface p-3.5 lg:col-start-1 lg:row-start-1">
            <legend className="sr-only">Ustawienia sklepu {settingsTitle}</legend>
            <h2 className={panelTitleClassName}>{settingsTitle} · ustawienia</h2>

            <TextField
              label="Nazwa"
              name="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={errors.name}
            />

            <div className="flex flex-col gap-1.5">
              <span id="store-domains" className="text-xs font-semibold">
                Domeny
              </span>
              <ul aria-labelledby="store-domains" className="border border-line">
                {domains.map((row, index) => {
                  const label = row.host === "" ? `${index + 1}` : row.host;
                  const error = errors[`domains.${index}.host`];

                  return (
                    <li
                      key={row.key}
                      className="flex flex-col gap-1 border-b border-line px-2.5 py-1.5 last:border-0"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Input
                          name="domain_host"
                          required
                          aria-label={`Domena ${index + 1}`}
                          invalid={error !== undefined}
                          value={row.host}
                          placeholder="np. sklep.example.pl"
                          onChange={(event) =>
                            setDomains((rows) =>
                              rows.map((item) =>
                                item.key === row.key
                                  ? { ...item, host: event.target.value.trim() }
                                  : item,
                              ),
                            )
                          }
                          className="mono h-7! min-w-0 flex-1 text-xs!"
                        />
                        <Checkbox
                          type="radio"
                          name="primary_domain"
                          value={String(index)}
                          checked={row.key === primaryKey}
                          onChange={() => setPrimaryKey(row.key)}
                          label="podstawowa"
                          className="text-xs"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon
                          disabled={domains.length === 1}
                          onClick={() => removeDomain(row.key)}
                          aria-label={`Usuń domenę ${label}`}
                          className="size-7"
                        >
                          <CloseIcon size={16} />
                        </Button>
                      </div>
                      {error !== undefined && <FieldMessages messages={[error]} />}
                    </li>
                  );
                })}
              </ul>
              <FieldMessages messages={errorsUnder(errors, "domains", /^domains\.\d+\.host$/)} />
              <Button variant="secondary" size="sm" className="self-start" onClick={addDomain}>
                <PlusIcon size={16} />
                Dodaj domenę
              </Button>
            </div>

            <div className="flex flex-col gap-2.5">
              <Checkbox
                name="is_primary"
                defaultChecked={defaults.checked("is_primary", store?.is_primary ?? false)}
                label={
                  <span className="flex flex-col">
                    Sklep główny
                    <span className="text-xs text-ink-2">
                      Tylko jeden sklep może być główny, obsługuje nieznane domeny.
                      {otherPrimary !== null && ` Teraz: ${otherPrimary}.`}
                    </span>
                  </span>
                }
              />
              <Checkbox
                name="is_active"
                label="Sklep aktywny"
                defaultChecked={defaults.checked("is_active", store?.is_active ?? true)}
              />
              <FieldMessages
                messages={[errors.is_active, errors.is_primary].filter((m) => m !== undefined)}
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <TextField
                label="Slug"
                name="slug"
                required
                defaultValue={defaults.text("slug", store?.slug)}
                hint="Małe litery, cyfry i myślniki."
                error={errors.slug}
                inputClassName="mono"
              />
              <TextField
                label="Prefiks numeru zamówienia"
                name="order_number_prefix"
                required
                defaultValue={defaults.text("order_number_prefix", store?.order_number_prefix)}
                hint="2–16 wielkich liter lub cyfr, np. AUTO."
                error={errors.order_number_prefix}
                inputClassName="mono"
              />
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
                inputClassName="mono"
              />
            </div>
          </fieldset>

          <ThemeEditor
            storeName={name}
            preset={theme.preset}
            accent={theme.accent}
            accentDark={theme.accentDark}
            errors={errors}
            onChange={(values) => setTheme((current) => ({ ...current, ...values }))}
            className="lg:col-start-2 lg:row-span-2 lg:row-start-1"
            footer={
              <div className="flex justify-end gap-2">
                <Button
                  type="reset"
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    event.preventDefault();
                    onReset();
                  }}
                >
                  Przywróć
                </Button>
                <SubmitButton intent="save" pendingLabel="Zapisywanie…" size="sm">
                  {submitLabel}
                </SubmitButton>
              </div>
            }
          />
        </Form>
        {aside !== undefined && <div className="lg:col-start-1 lg:row-start-2">{aside}</div>}
      </div>
    </div>
  );
}

export function StoreForm({ failure, ...props }: StoreFormProps) {
  const [reset, setReset] = useState<{ count: number; dismissed?: FormFailure }>({ count: 0 });

  return (
    <StoreFormBody
      key={reset.count}
      {...props}
      failure={undismissedFailure(failure, reset.dismissed)}
      onReset={() => setReset((current) => ({ count: current.count + 1, dismissed: failure }))}
    />
  );
}
