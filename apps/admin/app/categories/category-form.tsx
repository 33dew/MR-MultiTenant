import { SelectField, TextareaField, TextField } from "@multitenant/ui";
import { Form } from "react-router";

import { FailureAlert, SubmitButton } from "~/components/form-parts";
import { type AdminCategory, descendantIds, flattenCategories } from "~/lib/admin-data";
import type { FormFailure } from "~/lib/form-errors";
import { formDefaults } from "~/lib/form-values";
import { MAX_POSITION } from "~/lib/forms";
import { SearchFields } from "~/seo/search-fields";
import type { PreviewStore } from "~/seo/search-preview";

export interface CategoryFormProps {
  storeId: number;
  tree: readonly AdminCategory[];
  category?: AdminCategory;
  failure?: FormFailure;
  submitLabel: string;
  previewStore: PreviewStore | null;
}

export function CategoryForm({
  storeId,
  tree,
  category,
  failure,
  submitLabel,
  previewStore,
}: CategoryFormProps) {
  const errors = failure?.errors ?? {};
  const defaults = formDefaults(failure?.values);
  const excluded = category === undefined ? new Set<number>() : descendantIds(category);
  const parents = flattenCategories(tree).filter(({ category: item }) => !excluded.has(item.id));

  return (
    <Form method="post" className="flex flex-col gap-3.5">
      <FailureAlert failure={failure} />
      <input type="hidden" name="store_id" value={storeId} />
      <TextField
        label="Nazwa"
        name="name"
        required
        defaultValue={defaults.text("name", category?.name)}
        error={errors.name}
      />
      <TextField
        label="Slug"
        name="slug"
        required={category !== undefined}
        defaultValue={defaults.text("slug", category?.slug)}
        hint={category === undefined ? "Zostaw puste, aby utworzyć z nazwy." : undefined}
        error={errors.slug}
      />
      <SelectField
        label="Kategoria nadrzędna"
        name="parent_id"
        defaultValue={defaults.text("parent_id", category?.parent_id)}
        error={errors.parent_id}
      >
        <option value="">Brak (kategoria główna)</option>
        {parents.map(({ category: item, depth }) => (
          <option key={item.id} value={item.id}>
            {`${"— ".repeat(depth)}${item.name}`}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Pozycja"
        name="position"
        type="number"
        min={0}
        max={MAX_POSITION}
        defaultValue={defaults.text("position", category?.position ?? 0)}
        hint="Mniejsza liczba wyżej w menu."
        error={errors.position}
        className="max-w-40"
      />
      <TextareaField
        label="Opis"
        optional="(opcjonalnie)"
        name="description"
        rows={4}
        maxLength={2000}
        defaultValue={defaults.text("description", category?.description)}
        hint="Sklep pokaże go nad listą produktów. Dwa, trzy zdania o tym, co klient tu znajdzie."
        error={errors.description}
      />
      <fieldset className="flex min-w-0 flex-col gap-3.5 border-t border-line pt-3.5">
        <legend className="sr-only">Wynik w wyszukiwarce</legend>
        <span aria-hidden="true" className="text-xs font-[650]">
          Wynik w wyszukiwarce
        </span>
        <SearchFields
          store={previewStore}
          pathPrefix="/c/"
          name={defaults.text("name", category?.name)}
          slug={defaults.text("slug", category?.slug)}
          description={defaults.text("description", category?.description)}
          metaTitle={defaults.text("meta_title", category?.meta_title)}
          metaDescription={defaults.text("meta_description", category?.meta_description)}
          errors={errors}
        />
      </fieldset>
      <SubmitButton intent="save" pendingLabel="Zapisywanie…" size="sm" className="self-start">
        {submitLabel}
      </SubmitButton>
    </Form>
  );
}
