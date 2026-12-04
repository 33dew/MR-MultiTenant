import { cx, Input, TextField } from "@multitenant/ui";
import { Form } from "react-router";

import { DeleteForm, SubmitButton } from "~/components/form-parts";
import { panelTitleClassName } from "~/components/panel";
import type { AdminProduct } from "~/lib/admin-data";
import type { FieldErrors } from "~/lib/form-errors";

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";

export interface ProductImagesProps {
  product: AdminProduct;
  errors: FieldErrors;
  className?: string;
}

export function ProductImages({ product, errors, className }: ProductImagesProps) {
  const images = [...(product.images ?? [])].sort((a, b) => a.position - b.position);

  return (
    <section
      aria-labelledby="product-images-title"
      className={cx("flex min-w-0 flex-col gap-3 border border-line bg-surface p-4", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="product-images-title" className={panelTitleClassName}>
          Zdjęcia <span className="mono font-normal text-ink-3">{images.length}</span>
        </h2>
        <span className="text-xs text-ink-2">Pierwsze zdjęcie jest główne.</span>
      </div>

      {images.length > 0 && (
        <ul className="flex flex-wrap gap-2.5">
          {images.map((image, index) => (
            <li key={image.id} className="flex w-30 flex-col gap-1">
              <div
                className={cx(
                  "layers size-30 overflow-hidden rounded-xs bg-sunk",
                  index === 0 && "outline-2 -outline-offset-2 outline-ink",
                )}
              >
                <img src={image.url} alt={image.alt ?? ""} className="size-full object-cover" />
              </div>
              <div className="flex items-center justify-between gap-1 text-xs">
                <span className={index === 0 ? "font-semibold" : "text-ink-2"}>
                  {index === 0 ? "Główne" : index + 1}
                </span>
                <DeleteForm
                  label="Usuń"
                  accessibleLabel={`Usuń zdjęcie ${index + 1}${image.alt === null ? "" : `: ${image.alt}`}`}
                  intent="delete-image"
                  hiddenFields={{ image_id: String(image.id) }}
                  confirmation="Usunąć to zdjęcie?"
                  align={index === 0 ? "start" : "end"}
                  quiet
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Form
        method="post"
        encType="multipart/form-data"
        className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-end"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor="product-image" className="text-xs font-semibold">
            Nowe zdjęcie <span className="font-normal text-ink-3">JPG, PNG lub WebP, do 5 MB</span>
          </label>
          <Input
            id="product-image"
            type="file"
            name="image"
            required
            accept={ACCEPTED_IMAGE_TYPES}
            invalid={errors.image !== undefined}
            aria-describedby={errors.image === undefined ? undefined : "product-image-error"}
            className="py-1 file:mr-3 file:h-6 file:rounded-xs file:border-0 file:bg-sunk file:px-2.5 file:text-xs file:text-ink"
          />
          {errors.image !== undefined && (
            <p id="product-image-error" className="text-xs font-semibold text-err">
              {errors.image}
            </p>
          )}
        </div>
        <TextField label="Opis zdjęcia (alt)" name="alt" error={errors.alt} className="flex-1" />
        <SubmitButton intent="upload-image" pendingLabel="Wysyłanie…" variant="secondary" size="sm">
          Dodaj zdjęcie
        </SubmitButton>
      </Form>
    </section>
  );
}
