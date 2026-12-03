import { Checkbox, cx, Input, SelectField, TextareaField, TextField } from "@multitenant/ui";
import { useState } from "react";
import { Form } from "react-router";

import { FailureAlert, FieldMessages, FormSection, SubmitButton } from "~/components/form-parts";
import { indentClassName } from "~/components/indent";
import {
  type AdminProduct,
  type AdminStore,
  flattenCategories,
  productStatuses,
} from "~/lib/admin-data";
import { errorsUnder, type FormFailure } from "~/lib/form-errors";
import { type FormDefaults, formDefaults } from "~/lib/form-values";
import { formatPriceInput, MAX_POSITION, MAX_STOCK } from "~/lib/forms";
import { useHydrated } from "~/lib/use-hydrated";

import type { StoreCategories } from "./products.server";

interface Assignment {
  assigned: boolean;
  visible: boolean;
  position: string;
}

function initialAssignments(
  stores: readonly Pick<AdminStore, "id">[],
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

export interface ProductFormProps {
  product?: AdminProduct;
  stores: readonly Pick<AdminStore, "id" | "name">[];
  categories: readonly StoreCategories[];
  failure?: FormFailure;
  submitLabel: string;
}

export function ProductForm({
  product,
  stores,
  categories,
  failure,
  submitLabel,
}: ProductFormProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const hydrated = useHydrated();
  const [assignments, setAssignments] = useState(() =>
    initialAssignments(stores, product, defaults),
  );
  const [madeToOrder, setMadeToOrder] = useState(
    defaults.submitted
      ? defaults.text("stock_mode", "") === "made_to_order"
      : product !== undefined && product.stock_quantity === null,
  );
  const selectedCategories = new Set(
    defaults.all(
      "category_ids",
      (product?.categories ?? []).map((category) => String(category.id)),
    ),
  );

  const update = (storeId: number, changes: Partial<Assignment>) =>
    setAssignments((current) => {
      const previous = current[storeId] ?? { assigned: false, visible: true, position: "0" };

      return { ...current, [storeId]: { ...previous, ...changes } };
    });

  return (
    <Form method="post" className="flex flex-col gap-8">
      <FailureAlert failure={failure} />

      <FormSection title="Produkt" description="Nazwa, identyfikatory i opis.">
        <TextField
          label="Nazwa"
          name="name"
          required
          defaultValue={defaults.text("name", product?.name)}
          error={errors.name}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Slug"
            name="slug"
            defaultValue={defaults.text("slug", product?.slug)}
            required={product !== undefined}
            hint={product === undefined ? "Zostaw puste, aby utworzyć z nazwy." : undefined}
            error={errors.slug}
          />
          <TextField
            label="SKU"
            name="sku"
            required
            defaultValue={defaults.text("sku", product?.sku)}
            error={errors.sku}
          />
        </div>
        <SelectField
          label="Status"
          name="status"
          defaultValue={defaults.text("status", product?.status ?? "draft")}
          error={errors.status}
          className="sm:max-w-xs"
        >
          {productStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </SelectField>
        <TextareaField
          label="Opis"
          name="description"
          rows={6}
          defaultValue={defaults.text("description", product?.description)}
          error={errors.description}
        />
      </FormSection>

      <FormSection title="Cena i magazyn" description="Cena brutto w złotych.">
        <TextField
          label="Cena (zł)"
          name="price"
          required
          inputMode="decimal"
          defaultValue={defaults.text(
            "price",
            product?.price == null ? "" : formatPriceInput(product.price.amount),
          )}
          placeholder="49,99"
          error={errors.price}
          className="sm:max-w-xs"
        />
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1.5 text-body-sm font-medium text-ink">Stan magazynowy</legend>
          <Checkbox
            type="radio"
            name="stock_mode"
            value="tracked"
            checked={!madeToOrder}
            onChange={() => setMadeToOrder(false)}
            label="Liczba sztuk w magazynie"
          />
          <div className="pl-6">
            <label htmlFor="stock-quantity" className="sr-only">
              Liczba sztuk
            </label>
            <Input
              id="stock-quantity"
              name="stock_quantity"
              type="number"
              min={0}
              step={1}
              disabled={hydrated && madeToOrder}
              max={MAX_STOCK}
              defaultValue={defaults.text("stock_quantity", product?.stock_quantity ?? 0)}
              invalid={errors.stock_quantity !== undefined}
              aria-describedby={
                errors.stock_quantity === undefined ? undefined : "stock-quantity-error"
              }
              className="w-40 tabular-nums"
            />
            {errors.stock_quantity !== undefined && (
              <p id="stock-quantity-error" className="mt-1.5 text-caption text-danger">
                {errors.stock_quantity}
              </p>
            )}
          </div>
          <Checkbox
            type="radio"
            name="stock_mode"
            value="made_to_order"
            checked={madeToOrder}
            onChange={() => setMadeToOrder(true)}
            label="Na zamówienie (drukowany po złożeniu zamówienia)"
          />
        </fieldset>
      </FormSection>

      <FormSection
        title="Sklepy"
        description="W których sklepach produkt jest sprzedawany. Pozycja ustala kolejność na liście."
      >
        <ul className="flex flex-col divide-y divide-hairline rounded-lg border border-hairline">
          {stores.map((store) => {
            const assignment = assignments[store.id];
            const assigned = assignment?.assigned ?? false;
            const locked = hydrated && !assigned;

            return (
              <li
                key={store.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <Checkbox
                  name="store_ids"
                  value={store.id}
                  checked={assigned}
                  onChange={(event) => update(store.id, { assigned: event.target.checked })}
                  label={<span className="font-medium">{store.name}</span>}
                />
                <div className={cx("flex items-center gap-5", locked && "opacity-50")}>
                  <Checkbox
                    name={`store_visible_${store.id}`}
                    checked={assignment?.visible ?? true}
                    disabled={locked}
                    aria-label={`Widoczny w sklepie ${store.name}`}
                    onChange={(event) => update(store.id, { visible: event.target.checked })}
                    label="Widoczny"
                  />
                  <div className="flex items-center gap-2">
                    <label htmlFor={`store-position-${store.id}`} className="text-body-sm text-ink">
                      Pozycja
                    </label>
                    <Input
                      id={`store-position-${store.id}`}
                      name={`store_position_${store.id}`}
                      type="number"
                      min={0}
                      max={MAX_POSITION}
                      value={assignment?.position ?? "0"}
                      disabled={locked}
                      aria-label={`Pozycja w sklepie ${store.name}`}
                      invalid={errors[`store_position_${store.id}`] !== undefined}
                      onChange={(event) => update(store.id, { position: event.target.value })}
                      className="h-8 w-20 tabular-nums"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <FieldMessages
          messages={[
            ...stores.flatMap((store) => {
              const message = errors[`store_position_${store.id}`];

              return message === undefined ? [] : [`${store.name}: ${message}`];
            }),
            ...errorsUnder(errors, "stores"),
          ]}
        />
      </FormSection>

      <FormSection title="Kategorie" description="Kategorie są osobne dla każdego sklepu.">
        <div className="grid gap-6 sm:grid-cols-2">
          {categories.map(({ store, categories: tree }) => (
            <fieldset key={store.id} className="flex flex-col gap-2">
              <legend className="mb-2 text-body-sm font-medium text-ink">{store.name}</legend>
              {tree.length === 0 ? (
                <p className="text-body-sm text-ink-mute">Brak kategorii.</p>
              ) : (
                flattenCategories(tree).map(({ category, depth }) => (
                  <Checkbox
                    key={category.id}
                    name="category_ids"
                    value={category.id}
                    defaultChecked={selectedCategories.has(String(category.id))}
                    label={category.name}
                    className={indentClassName(depth)}
                  />
                ))
              )}
            </fieldset>
          ))}
        </div>
        <FieldMessages messages={errorsUnder(errors, "category_ids")} />
      </FormSection>

      <div className="flex justify-end border-hairline border-t pt-6">
        <SubmitButton intent="save" pendingLabel="Zapisywanie…">
          {submitLabel}
        </SubmitButton>
      </div>
    </Form>
  );
}
