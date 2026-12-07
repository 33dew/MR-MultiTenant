import {
  buttonClassName,
  Checkbox,
  cx,
  Field,
  FieldError,
  FieldHint,
  Input,
  Select,
  TableHeaderCell,
  TextareaField,
  TextField,
} from "@multitenant/ui";
import { type ReactNode, useState } from "react";
import { Form, Link } from "react-router";

import { FailureAlert, FieldMessages, FormSection, SubmitButton } from "~/components/form-parts";
import { StoreDot } from "~/components/store-dot";
import {
  type AdminProduct,
  flattenCategories,
  type LayoutStore,
  productStatuses,
} from "~/lib/admin-data";
import { errorsUnder, type FormFailure } from "~/lib/form-errors";
import { type FormDefaults, formDefaults } from "~/lib/form-values";
import { formatPriceInput, MAX_LEAD_TIME_DAYS, MAX_POSITION, MAX_STOCK } from "~/lib/forms";
import { useHydrated } from "~/lib/use-hydrated";
import { SearchFields } from "~/seo/search-fields";
import type { PreviewStore } from "~/seo/search-preview";

import { LOW_STOCK } from "./availability";
import { ProductFaqFields, ProductSpecsFields } from "./product-facts-fields";
import type { StoreCategories } from "./products.server";

export const PRODUCT_FORM_ID = "product-form";

type FormStore = Pick<LayoutStore, "id" | "name" | "theme">;

interface Assignment {
  assigned: boolean;
  visible: boolean;
  position: string;
}

function initialAssignments(
  stores: readonly FormStore[],
  product: AdminProduct | undefined,
  defaults: FormDefaults,
): Record<number, Assignment> {
  const assigned = new Set(
    defaults.all(
      "store_ids",
      (product?.stores ?? []).map((store) => String(store.id)),
    ),
  );

  return Object.fromEntries(
    stores.map((store) => {
      const saved = product?.stores?.find((item) => item.id === store.id);
      const isAssigned = assigned.has(String(store.id));

      return [
        store.id,
        {
          assigned: isAssigned,
          visible: defaults.submitted
            ? defaults.checked(`store_visible_${store.id}`, true) || !isAssigned
            : saved === undefined || saved.is_visible,
          position: defaults.text(`store_position_${store.id}`, saved?.position ?? 0),
        },
      ];
    }),
  );
}

function Addon({ children, side }: { children: ReactNode; side: "start" | "end" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "mono flex shrink-0 items-center border border-line-strong bg-sunk px-2.5 text-xs text-ink-3",
        side === "start" ? "rounded-l-xs border-r-0" : "rounded-r-xs border-l-0",
      )}
    >
      {children}
    </span>
  );
}

export interface ProductFormProps {
  product?: AdminProduct;
  stores: readonly FormStore[];
  categories: readonly StoreCategories[];
  failure?: FormFailure;
  submitLabel: string;
  previewStore: PreviewStore | null;
  images?: ReactNode;
  aside?: ReactNode;
}

export function ProductForm({
  product,
  stores,
  categories,
  failure,
  submitLabel,
  previewStore,
  images,
  aside,
}: ProductFormProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const hydrated = useHydrated();
  const [dirty, setDirty] = useState(false);
  const [assignments, setAssignments] = useState(() =>
    initialAssignments(stores, product, defaults),
  );
  const [madeToOrder, setMadeToOrder] = useState(
    defaults.submitted
      ? defaults.text("stock_mode", "") === "made_to_order"
      : product !== undefined && product.stock_quantity === null,
  );
  const [stock, setStock] = useState(() =>
    defaults.text("stock_quantity", product?.stock_quantity ?? 0),
  );
  const selectedCategories = new Set(
    defaults.all(
      "category_ids",
      (product?.categories ?? []).map((category) => String(category.id)),
    ),
  );
  const treeOf = new Map(categories.map((entry) => [entry.store.id, entry.categories]));
  const lowStock = !madeToOrder && stock !== "" && Number(stock) <= LOW_STOCK;

  const update = (storeId: number, changes: Partial<Assignment>) =>
    setAssignments((current) => {
      const previous = current[storeId] ?? { assigned: false, visible: true, position: "0" };

      return { ...current, [storeId]: { ...previous, ...changes } };
    });

  const stockOption = (value: "tracked" | "made_to_order", title: string, children: ReactNode) => {
    const selected = (value === "made_to_order") === madeToOrder;

    return (
      <div
        className={cx(
          "flex flex-col gap-2.5 rounded-xs border p-3",
          selected ? "border-ink" : "border-line",
        )}
      >
        <Checkbox
          type="radio"
          name="stock_mode"
          value={value}
          checked={selected}
          onChange={() => setMadeToOrder(value === "made_to_order")}
          label={<strong>{title}</strong>}
        />
        <div className={cx("flex flex-col gap-1.5 pl-6.5", hydrated && !selected && "opacity-55")}>
          {children}
        </div>
      </div>
    );
  };

  return (
    <>
      <FailureAlert failure={failure} />
      <div className="grid items-start gap-4.5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <Form
          id={PRODUCT_FORM_ID}
          method="post"
          className="contents"
          onChange={() => setDirty(true)}
        >
          <FormSection title="Podstawowe" className="order-1 lg:col-start-1">
            <div className="grid gap-3.5 sm:grid-cols-6">
              <TextField
                label="Nazwa"
                name="name"
                required
                defaultValue={defaults.text("name", product?.name)}
                error={errors.name}
                className="sm:col-span-4"
              />
              <TextField
                label="SKU"
                name="sku"
                required
                defaultValue={defaults.text("sku", product?.sku)}
                error={errors.sku}
                className="sm:col-span-2"
                inputClassName="mono"
              />
              <Field
                label="Slug"
                error={errors.slug}
                hint={product === undefined ? "Zostaw puste, aby utworzyć z nazwy." : undefined}
                className="sm:col-span-6"
              >
                {(control) => (
                  <span className="flex">
                    <Addon side="start">/p/</Addon>
                    <Input
                      {...control}
                      name="slug"
                      defaultValue={defaults.text("slug", product?.slug)}
                      required={product !== undefined}
                      className="mono rounded-l-none"
                    />
                  </span>
                )}
              </Field>
              <TextareaField
                label="Opis"
                name="description"
                rows={5}
                defaultValue={defaults.text("description", product?.description)}
                error={errors.description}
                className="sm:col-span-6"
              />
            </div>
          </FormSection>

          <FormSection title="Cena i dostępność" className="order-3 lg:col-start-1">
            <Field label="Cena (zł)" error={errors.price} className="w-52">
              {(control) => (
                <span className="flex">
                  <Input
                    {...control}
                    name="price"
                    required
                    inputMode="decimal"
                    defaultValue={defaults.text(
                      "price",
                      product?.price == null ? "" : formatPriceInput(product.price.amount),
                    )}
                    placeholder="49,99"
                    className="rounded-r-none text-right tabular-nums"
                  />
                  <Addon side="end">zł</Addon>
                </span>
              )}
            </Field>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Dostępność</legend>
              {stockOption(
                "tracked",
                "Ze stanu magazynowego",
                <>
                  <label htmlFor="stock-quantity" className="text-xs font-semibold">
                    Liczba sztuk
                  </label>
                  <Input
                    id="stock-quantity"
                    name="stock_quantity"
                    type="number"
                    min={0}
                    step={1}
                    max={MAX_STOCK}
                    disabled={hydrated && madeToOrder}
                    value={stock}
                    onChange={(event) => setStock(event.target.value)}
                    invalid={errors.stock_quantity !== undefined}
                    aria-describedby="stock-quantity-message"
                    className="w-25 tabular-nums"
                  />
                  {errors.stock_quantity !== undefined ? (
                    <FieldError id="stock-quantity-message">{errors.stock_quantity}</FieldError>
                  ) : (
                    <FieldHint id="stock-quantity-message">
                      {lowStock ? (
                        <span className="text-warn">
                          Niski stan: sklep pokaże, że zostało niewiele sztuk.
                        </span>
                      ) : (
                        "Sprzedaż zmniejsza stan, anulowanie go przywraca."
                      )}
                    </FieldHint>
                  )}
                </>,
              )}
              {stockOption(
                "made_to_order",
                "Na zamówienie",
                <>
                  <span className="text-xs text-ink-2">
                    Drukowany po złożeniu zamówienia, bez limitu sztuk.
                  </span>
                  <label htmlFor="lead-time-days" className="text-xs font-semibold">
                    Czas realizacji
                  </label>
                  <span className="flex">
                    <Input
                      id="lead-time-days"
                      name="lead_time_days"
                      type="number"
                      min={1}
                      step={1}
                      max={MAX_LEAD_TIME_DAYS}
                      disabled={hydrated && !madeToOrder}
                      defaultValue={defaults.text("lead_time_days", product?.lead_time_days)}
                      invalid={errors.lead_time_days !== undefined}
                      aria-describedby="lead-time-days-message"
                      className="w-20 rounded-r-none tabular-nums"
                    />
                    <Addon side="end">dni rob.</Addon>
                  </span>
                  {errors.lead_time_days !== undefined ? (
                    <FieldError id="lead-time-days-message">{errors.lead_time_days}</FieldError>
                  ) : (
                    <FieldHint id="lead-time-days-message">
                      Sklep napisze „wyślemy w N dni roboczych”. Puste pole ukryje termin.
                    </FieldHint>
                  )}
                </>,
              )}
            </fieldset>
          </FormSection>

          <FormSection
            title="Sklepy i kategorie"
            description="Zaznacz sklep, aby sprzedawać w nim produkt. Pozycja ustala kolejność na liście."
            className="order-4 lg:col-start-1"
            flush
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <TableHeaderCell>Sklep</TableHeaderCell>
                    <TableHeaderCell className="text-center">Widoczny</TableHeaderCell>
                    <TableHeaderCell>Pozycja na liście</TableHeaderCell>
                    <TableHeaderCell>Kategorie w tym sklepie</TableHeaderCell>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store) => {
                    const assignment = assignments[store.id];
                    const assigned = assignment?.assigned ?? false;
                    const locked = hydrated && !assigned;
                    const tree = flattenCategories(treeOf.get(store.id) ?? []);
                    const positionError = errors[`store_position_${store.id}`];

                    return (
                      <tr key={store.id} className="border-b border-line align-top last:border-0">
                        <td className="px-3 py-2.5">
                          <Checkbox
                            name="store_ids"
                            value={store.id}
                            checked={assigned}
                            onChange={(event) =>
                              update(store.id, { assigned: event.target.checked })
                            }
                            label={
                              <span className="inline-flex items-center gap-1.5 font-semibold">
                                <StoreDot theme={store.theme} />
                                {store.name}
                              </span>
                            }
                          />
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            name={`store_visible_${store.id}`}
                            checked={assignment?.visible ?? true}
                            disabled={locked}
                            aria-label={`Widoczny w sklepie ${store.name}`}
                            onChange={(event) =>
                              update(store.id, { visible: event.target.checked })
                            }
                            className="mt-0.5 size-4 cursor-pointer accent-ink disabled:cursor-not-allowed"
                          />
                        </td>
                        <td className="px-3 py-1.5">
                          <Input
                            name={`store_position_${store.id}`}
                            type="number"
                            min={0}
                            max={MAX_POSITION}
                            value={assignment?.position ?? "0"}
                            disabled={locked}
                            aria-label={`Pozycja w sklepie ${store.name}`}
                            invalid={positionError !== undefined}
                            onChange={(event) => update(store.id, { position: event.target.value })}
                            className="w-18 tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-2">
                          {tree.length === 0 ? (
                            <span className="text-ink-3">Ten sklep nie ma kategorii.</span>
                          ) : (
                            <fieldset className="flex flex-col gap-1">
                              <legend className="sr-only">Kategorie w sklepie {store.name}</legend>
                              {tree.map(({ category, path }) => (
                                <Checkbox
                                  key={category.id}
                                  name="category_ids"
                                  value={category.id}
                                  disabled={locked}
                                  defaultChecked={selectedCategories.has(String(category.id))}
                                  label={path.map((part, index) => (
                                    <span key={part}>
                                      {index > 0 && (
                                        <span aria-hidden="true" className="text-ink-3">
                                          {" › "}
                                        </span>
                                      )}
                                      {part}
                                    </span>
                                  ))}
                                />
                              ))}
                            </fieldset>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4 empty:hidden">
              <FieldMessages
                messages={[
                  ...stores.flatMap((store) => {
                    const message = errors[`store_position_${store.id}`];

                    return message === undefined ? [] : [`${store.name}: ${message}`];
                  }),
                  ...errorsUnder(errors, "stores"),
                  ...errorsUnder(errors, "category_ids"),
                ]}
              />
            </div>
          </FormSection>

          <ProductSpecsFields
            product={product}
            defaults={defaults}
            errors={errors}
            className="order-5 lg:col-start-1"
          />

          <ProductFaqFields
            product={product}
            defaults={defaults}
            errors={errors}
            className="order-6 lg:col-start-1"
          />

          <FormSection
            title="Wynik w wyszukiwarce"
            description="Tak produkt może wyglądać w Google. Adres zmienisz polem „Slug”, stary adres przekieruje na nowy."
            className="order-7 lg:col-start-1"
          >
            <SearchFields
              store={previewStore}
              pathPrefix="/p/"
              name={defaults.text("name", product?.name)}
              slug={defaults.text("slug", product?.slug)}
              description={defaults.text("description", product?.description)}
              metaTitle={defaults.text("meta_title", product?.meta_title)}
              metaDescription={defaults.text("meta_description", product?.meta_description)}
              errors={errors}
            />
          </FormSection>
        </Form>

        {images}

        <aside
          aria-label="Publikacja"
          className={cx(
            "order-2 flex flex-col gap-4.5 lg:col-start-2 lg:row-start-1",
            images === undefined ? "lg:row-span-3" : "lg:row-span-4",
          )}
        >
          <section className="flex flex-col gap-2.5 border border-line bg-surface p-3.5">
            <Field
              label="Status"
              error={errors.status}
              hint="Szkic i zarchiwizowany nie są widoczne w żadnym sklepie."
            >
              {(control) => (
                <Select
                  {...control}
                  form={PRODUCT_FORM_ID}
                  name="status"
                  defaultValue={defaults.text("status", product?.status ?? "draft")}
                  onChange={() => setDirty(true)}
                >
                  {productStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </section>
          {aside}
        </aside>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 -mb-5 flex flex-wrap items-center gap-2.5 border-t border-line bg-surface px-4 py-2.5 sm:-mx-6 sm:-mb-6 sm:px-6">
        {dirty && (
          <span className="flex items-center gap-1.5 text-xs" role="status">
            <span aria-hidden="true" className="size-2 rounded-full bg-warn" />
            Niezapisane zmiany
          </span>
        )}
        <span className="flex-1" />
        <Link to="/products" className={buttonClassName({ variant: "ghost", size: "sm" })}>
          Anuluj
        </Link>
        <SubmitButton intent="save" pendingLabel="Zapisywanie…" size="sm" form={PRODUCT_FORM_ID}>
          {submitLabel}
        </SubmitButton>
      </div>
    </>
  );
}
