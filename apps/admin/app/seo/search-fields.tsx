import { cx, Field, formatPageTitle, Input, Textarea } from "@multitenant/ui";
import { type RefObject, useEffect, useRef, useState } from "react";

import type { FieldErrors } from "~/lib/form-errors";

import {
  clip,
  DESCRIPTION_LIMIT,
  type PreviewStore,
  previewUrl,
  slugPreview,
  squish,
  TITLE_LIMIT,
} from "./search-preview";

export interface SearchPreviewProps {
  url: string;
  title: string;
  description: string;
  className?: string;
}

export function SearchPreview({ url, title, description, className }: SearchPreviewProps) {
  return (
    <figure
      className={cx(
        "flex min-w-0 flex-col gap-0.5 rounded-xs border border-line bg-surface px-3.5 py-3",
        className,
      )}
    >
      <figcaption className="sr-only">Podgląd wyniku w wyszukiwarce</figcaption>
      <span className="truncate text-xs text-ink-2">{url}</span>
      <span className="text-[1.0625rem] leading-snug text-info">{clip(title, TITLE_LIMIT)}</span>
      <span className="text-xs leading-normal text-ink-2">
        {description === "" ? (
          <span className="text-ink-3">
            Brak opisu. Wyszukiwarka sama wybierze fragment strony.
          </span>
        ) : (
          clip(description, DESCRIPTION_LIMIT)
        )}
      </span>
    </figure>
  );
}

export function LengthCounter({ length, limit }: { length: number; limit: number }) {
  return (
    <span
      aria-hidden="true"
      className={cx("mono text-xs tabular-nums", length > limit ? "text-warn" : "text-ink-3")}
    >
      {length}/{limit}
    </span>
  );
}

export function useFormFields<Name extends string>(
  anchor: RefObject<HTMLElement | null>,
  initial: Record<Name, string>,
): Record<Name, string> {
  const [values, setValues] = useState(initial);

  useEffect(() => {
    const form = anchor.current?.closest("form");

    if (form === null || form === undefined) {
      return;
    }

    const read = () =>
      setValues((current) => {
        const next = { ...current };

        for (const name of Object.keys(current) as Name[]) {
          const field = form.elements.namedItem(name);

          if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
            next[name] = field.value;
          }
        }

        return next;
      });

    read();
    form.addEventListener("input", read);

    return () => form.removeEventListener("input", read);
  }, [anchor]);

  return values;
}

export interface SearchFieldsProps {
  store: PreviewStore | null;
  pathPrefix: string;
  name: string;
  slug: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
  fallbackDescription?: string | null;
  errors: FieldErrors;
  className?: string;
}

export function SearchFields({
  store,
  pathPrefix,
  fallbackDescription,
  errors,
  className,
  ...initial
}: SearchFieldsProps) {
  const anchor = useRef<HTMLDivElement>(null);
  const values = useFormFields(anchor, {
    name: initial.name,
    slug: initial.slug,
    description: initial.description,
    meta_title: initial.metaTitle,
    meta_description: initial.metaDescription,
  });
  const slug = squish(values.slug) === "" ? slugPreview(values.name) : squish(values.slug);
  const title = squish(squish(values.meta_title) === "" ? values.name : values.meta_title);
  const description =
    squish(values.meta_description) !== ""
      ? values.meta_description
      : squish(values.description) !== ""
        ? values.description
        : (fallbackDescription ?? "");

  return (
    <div ref={anchor} className={cx("flex flex-col gap-3.5", className)}>
      <SearchPreview
        url={previewUrl(
          store?.host ?? null,
          `${pathPrefix}${encodeURIComponent(slug === "" ? "…" : slug)}`,
        )}
        title={
          title === ""
            ? "Tytuł strony"
            : store === null
              ? title
              : formatPageTitle(store.titleTemplate, title, store.name)
        }
        description={squish(description)}
      />
      <Field
        label="Tytuł w wyszukiwarce"
        optional="(opcjonalnie)"
        hint="Puste pole użyje nazwy. Sklep dopisze swoją nazwę według szablonu tytułu."
        error={errors.meta_title}
        aside={<LengthCounter length={squish(values.meta_title).length} limit={TITLE_LIMIT} />}
      >
        {(control) => (
          <Input
            {...control}
            name="meta_title"
            maxLength={255}
            defaultValue={initial.metaTitle}
            placeholder={squish(values.name)}
          />
        )}
      </Field>
      <Field
        label="Opis w wyszukiwarce"
        optional="(opcjonalnie)"
        hint="Puste pole użyje początku opisu. Wyszukiwarka pokazuje około 160 znaków."
        error={errors.meta_description}
        aside={
          <LengthCounter
            length={squish(values.meta_description).length}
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
            defaultValue={initial.metaDescription}
          />
        )}
      </Field>
    </div>
  );
}
