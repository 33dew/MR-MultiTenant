import {
  Button,
  buttonClassName,
  Checkbox,
  CloseIcon,
  cx,
  dialogClassName,
  FilterIcon,
  formatMoney,
  Input,
} from "@multitenant/ui";
import { type MouseEvent, useId, useRef, useState } from "react";
import { Form, Link, useLocation, useSearchParams, useSubmit } from "react-router";

import {
  type ActiveFilter,
  AVAILABILITY_PARAM,
  activeFilters,
  availabilityOptions,
  clearFiltersHref,
  formatPriceParam,
  type ListFilters,
  PRICE_MAX_PARAM,
  PRICE_MIN_PARAM,
  type ProductFacets,
  withoutFilterHref,
} from "~/catalogue/listing";
import { useStorefront } from "~/store/use-storefront";

const FILTER_FORM_KEYS = new Set([AVAILABILITY_PARAM, PRICE_MIN_PARAM, PRICE_MAX_PARAM, "strona"]);

interface FilterFormProps {
  filters: ListFilters;
  facets: ProductFacets;
  className?: string;
  submitLabel?: string;
  autoSubmit?: boolean;
  onSubmit?: () => void;
}

function priceText(minor: number | null): string {
  return minor === null ? "" : formatPriceParam(minor);
}

function filtersKey(filters: ListFilters): string {
  return `${filters.availability.join()}|${filters.priceMin}|${filters.priceMax}`;
}

function useFilterFields(filters: ListFilters) {
  const [synced, setSynced] = useState(() => filtersKey(filters));
  const [availability, setAvailability] = useState(filters.availability);
  const [priceMin, setPriceMin] = useState(() => priceText(filters.priceMin));
  const [priceMax, setPriceMax] = useState(() => priceText(filters.priceMax));
  const key = filtersKey(filters);

  if (synced !== key) {
    setSynced(key);
    setAvailability(filters.availability);
    setPriceMin(priceText(filters.priceMin));
    setPriceMax(priceText(filters.priceMax));
  }

  return { availability, setAvailability, priceMin, setPriceMin, priceMax, setPriceMax };
}

function KeptParams() {
  const [searchParams] = useSearchParams();

  return [...searchParams]
    .filter(([key]) => !FILTER_FORM_KEYS.has(key))
    .map(([key, value]) => (
      <input key={`${key}=${value}`} type="hidden" name={key} value={value} />
    ));
}

export function FilterForm({
  filters,
  facets,
  className,
  submitLabel = "Zastosuj",
  autoSubmit = false,
  onSubmit,
}: FilterFormProps) {
  const { pathname } = useLocation();
  const submit = useSubmit();
  const store = useStorefront();
  const id = useId();
  const { min, max } = facets.price;
  const fields = useFilterFields(filters);

  return (
    <Form
      method="get"
      action={pathname}
      preventScrollReset
      className={cx("flex flex-col gap-8", className)}
      onSubmit={onSubmit}
    >
      <KeptParams />
      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="eyebrow mb-2.5 text-ink-3">Dostępność</legend>
        {availabilityOptions.map((option) => (
          <Checkbox
            key={option.value}
            name={AVAILABILITY_PARAM}
            value={option.param}
            checked={fields.availability.includes(option.value)}
            onChange={(event) => {
              const { checked } = event.currentTarget;

              fields.setAvailability((current) =>
                checked
                  ? [...current, option.value]
                  : current.filter((value) => value !== option.value),
              );

              if (autoSubmit) {
                submit(event.currentTarget.form, { preventScrollReset: true });
              }
            }}
            label={
              <span className="flex items-baseline gap-2">
                {option.label}
                <span className="mono text-[0.6875rem] text-ink-3">
                  {facets.availability[option.value]}
                </span>
              </span>
            }
          />
        ))}
      </fieldset>
      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="eyebrow mb-2.5 text-ink-3">Cena, zł</legend>
        <div className="flex items-center gap-2">
          <label htmlFor={`${id}-min`} className="sr-only">
            Cena od
          </label>
          <Input
            id={`${id}-min`}
            name={PRICE_MIN_PARAM}
            inputMode="decimal"
            autoComplete="off"
            placeholder={min === null ? "od" : `od ${formatPriceParam(min.amount)}`}
            value={fields.priceMin}
            onChange={(event) => fields.setPriceMin(event.currentTarget.value)}
            className="w-full min-w-0"
          />
          <span aria-hidden="true" className="text-ink-3">
            –
          </span>
          <label htmlFor={`${id}-max`} className="sr-only">
            Cena do
          </label>
          <Input
            id={`${id}-max`}
            name={PRICE_MAX_PARAM}
            inputMode="decimal"
            autoComplete="off"
            placeholder={max === null ? "do" : `do ${formatPriceParam(max.amount)}`}
            value={fields.priceMax}
            onChange={(event) => fields.setPriceMax(event.currentTarget.value)}
            className="w-full min-w-0"
          />
        </div>
        {min !== null && max !== null && (
          <p className="text-xs text-ink-3">
            Ceny w wynikach: {formatMoney(min, store.locale)} – {formatMoney(max, store.locale)}
          </p>
        )}
      </fieldset>
      {autoSubmit ? (
        <Button type="submit" variant="secondary" size="sm" className="self-start">
          {submitLabel}
        </Button>
      ) : (
        <Button type="submit" className="w-full">
          {submitLabel}
        </Button>
      )}
    </Form>
  );
}

export function FilterDrawer({ filters, facets }: { filters: ListFilters; facets: ProductFacets }) {
  const dialogId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const count = activeFilters(filters).length;

  function open(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    dialog.current?.showModal();
  }

  return (
    <>
      <details>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: summary is the native disclosure control */}
        <summary
          onClick={open}
          className={cx(
            buttonClassName({ variant: "secondary" }),
            "list-none max-sm:h-10 max-sm:px-3 [&::-webkit-details-marker]:hidden",
          )}
        >
          <FilterIcon aria-hidden="true" />
          <span className="max-sm:sr-only">Filtry</span>
          {count > 0 && (
            <span className="mono text-xs tabular-nums">
              <span className="sr-only">, aktywne: </span>
              {count}
            </span>
          )}
        </summary>
        <FilterForm filters={filters} facets={facets} className="pt-5" submitLabel="Pokaż wyniki" />
      </details>
      <dialog
        id={dialogId}
        ref={dialog}
        aria-labelledby={`${dialogId}-title`}
        className={cx(
          dialogClassName,
          "m-0 mt-auto h-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-b-none p-0 backdrop:bg-ink/40",
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
          <h2 id={`${dialogId}-title`} className="heading text-h4">
            Filtry
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Zamknij filtry"
            className={buttonClassName({ variant: "ghost", icon: true })}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>
        <FilterForm
          filters={filters}
          facets={facets}
          className="px-4 pt-5 pb-6"
          submitLabel="Pokaż wyniki"
          onSubmit={() => dialog.current?.close()}
        />
      </dialog>
    </>
  );
}

function filterLabel(
  filter: ActiveFilter,
  filters: ListFilters,
  format: (minor: number) => string,
) {
  if (filter.kind === "availability") {
    return (
      availabilityOptions.find((option) => option.value === filter.value)?.label ?? filter.value
    );
  }

  return filter.kind === "price-min"
    ? `Od ${format(filters.priceMin ?? 0)}`
    : `Do ${format(filters.priceMax ?? 0)}`;
}

export function ActiveFilters({ filters }: { filters: ListFilters }) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const store = useStorefront();
  const active = activeFilters(filters);

  if (active.length === 0) {
    return null;
  }

  const format = (minor: number) =>
    formatMoney({ amount: minor, currency: store.currency }, store.locale);

  return (
    <nav aria-label="Aktywne filtry" className="flex flex-wrap items-center gap-2">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {active.map((filter) => {
          const label = filterLabel(filter, filters, format);

          return (
            <li key={filter.kind === "availability" ? filter.value : filter.kind}>
              <Link
                to={withoutFilterHref(pathname, searchParams, filters, filter)}
                preventScrollReset
                aria-label={`Usuń filtr: ${label}`}
                className={buttonClassName({ variant: "secondary", size: "sm" })}
              >
                {label}
                <CloseIcon aria-hidden="true" className="size-3.5" />
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        to={clearFiltersHref(pathname, searchParams)}
        preventScrollReset
        className="link text-sm text-ink"
      >
        Wyczyść filtry
      </Link>
    </nav>
  );
}
