import { Button, CloseIcon, Input, PlusIcon, Textarea } from "@multitenant/ui";
import { type ReactNode, useState } from "react";

import { FieldMessages, FormSection } from "~/components/form-parts";
import type { AdminProduct } from "~/lib/admin-data";
import { addRow, type EditableRow, initialRows, removeRow, zipRows } from "~/lib/editable-rows";
import { errorsUnder, type FieldErrors } from "~/lib/form-errors";
import type { FormDefaults } from "~/lib/form-values";
import { MAX_QUESTIONS, MAX_SPECS } from "~/lib/forms";
import { useHydrated } from "~/lib/use-hydrated";

interface RowsEditorProps {
  initial: Array<[string, string]>;
  max: number;
  addLabel: string;
  removeLabel: (index: number) => string;
  children: (row: EditableRow, index: number) => ReactNode;
}

function RowsEditor({ initial, max, addLabel, removeLabel, children }: RowsEditorProps) {
  const hydrated = useHydrated();
  const [state, setState] = useState(() => initialRows(initial, max));

  return (
    <>
      <ol className="flex flex-col gap-2">
        {state.rows.map((row, index) => (
          <li key={row.key} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">{children(row, index)}</div>
            {hydrated && (
              <Button
                variant="ghost"
                size="sm"
                icon
                onClick={() => setState((current) => removeRow(current, row.key))}
                aria-label={removeLabel(index)}
                className="mt-1 size-7"
              >
                <CloseIcon size={16} />
              </Button>
            )}
          </li>
        ))}
      </ol>
      {hydrated && (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={state.rows.length >= max}
          onClick={() => setState(addRow)}
        >
          <PlusIcon size={16} />
          {addLabel}
        </Button>
      )}
    </>
  );
}

export interface ProductFactsFieldsProps {
  product: AdminProduct | undefined;
  defaults: FormDefaults;
  errors: FieldErrors;
  className?: string;
}

export function ProductSpecsFields({
  product,
  defaults,
  errors,
  className,
}: ProductFactsFieldsProps) {
  const saved = product?.specs ?? [];
  const initial = zipRows(
    defaults.all(
      "spec_label",
      saved.map((spec) => spec.label),
    ),
    defaults.all(
      "spec_value",
      saved.map((spec) => spec.value),
    ),
  );

  return (
    <FormSection
      title="Specyfikacja"
      description="Wymiary, materiał, skala. Sklep pokaże je w tabeli, a wyszukiwarki i asystenci AI odczytają je jako dane produktu. Puste wiersze są pomijane."
      className={className}
    >
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 pr-9 text-xs font-semibold sm:grid"
      >
        <span>Cecha</span>
        <span>Wartość</span>
      </div>
      <RowsEditor
        initial={initial}
        max={MAX_SPECS}
        addLabel="Dodaj cechę"
        removeLabel={(index) => `Usuń cechę ${index + 1}`}
      >
        {(row, index) => (
          <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <Input
              name="spec_label"
              defaultValue={row.first}
              maxLength={80}
              placeholder="Materiał"
              aria-label={`Cecha ${index + 1}`}
            />
            <Input
              name="spec_value"
              defaultValue={row.second}
              maxLength={255}
              placeholder="PLA, matowy"
              aria-label={`Wartość cechy ${index + 1}`}
            />
          </div>
        )}
      </RowsEditor>
      <FieldMessages messages={errorsUnder(errors, "specs")} />
    </FormSection>
  );
}

export function ProductFaqFields({
  product,
  defaults,
  errors,
  className,
}: ProductFactsFieldsProps) {
  const saved = product?.faq ?? [];
  const initial = zipRows(
    defaults.all(
      "faq_question",
      saved.map((item) => item.question),
    ),
    defaults.all(
      "faq_answer",
      saved.map((item) => item.answer),
    ),
  );

  return (
    <FormSection
      title="Pytania i odpowiedzi"
      description="Pytania, które zadają klienci. Pojawią się na stronie produktu i w danych dla wyszukiwarek."
      className={className}
    >
      <RowsEditor
        initial={initial}
        max={MAX_QUESTIONS}
        addLabel="Dodaj pytanie"
        removeLabel={(index) => `Usuń pytanie ${index + 1}`}
      >
        {(row, index) => (
          <div className="flex flex-col gap-1.5 border-l-2 border-line pl-3">
            <Input
              name="faq_question"
              defaultValue={row.first}
              maxLength={255}
              placeholder="Czy model jest gotowy do malowania?"
              aria-label={`Pytanie ${index + 1}`}
              className="font-semibold"
            />
            <Textarea
              name="faq_answer"
              defaultValue={row.second}
              rows={2}
              maxLength={2000}
              placeholder="Odpowiedź"
              aria-label={`Odpowiedź na pytanie ${index + 1}`}
            />
          </div>
        )}
      </RowsEditor>
      <FieldMessages messages={errorsUnder(errors, "faq")} />
    </FormSection>
  );
}
