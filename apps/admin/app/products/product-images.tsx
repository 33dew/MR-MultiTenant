import { Card, CardDescription, CardTitle, Input, TextField } from "@multitenant/ui";
import { Form } from "react-router";

import { DeleteForm, SubmitButton } from "~/components/form-parts";
import type { AdminProduct } from "~/lib/admin-data";
import type { FieldErrors } from "~/lib/form-errors";

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";

export interface ProductImagesProps {
  product: AdminProduct;
  errors: FieldErrors;
}

export function ProductImages({ product, errors }: ProductImagesProps) {
  const images = [...(product.images ?? [])].sort((a, b) => a.position - b.position);

  return (
    <Card className="flex flex-col gap-6">
      <div>
        <CardTitle>Zdjęcia</CardTitle>
        <CardDescription>JPG, PNG lub WebP, do 5 MB. Pierwsze zdjęcie jest główne.</CardDescription>
      </div>

      {images.length === 0 ? (
        <p className="text-body-sm text-ink-mute">Produkt nie ma jeszcze zdjęć.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-col gap-2">
              <div className="aspect-square overflow-hidden rounded-md border border-hairline bg-canvas-soft">
                <img src={image.url} alt={image.alt ?? ""} className="size-full object-cover" />
              </div>
              <p className="truncate text-caption text-ink-mute">
                {index === 0 ? "Główne · " : ""}
                {image.alt ?? "Bez opisu"}
              </p>
              <DeleteForm
                label="Usuń"
                accessibleLabel={`Usuń zdjęcie ${index + 1}${image.alt === null ? "" : `: ${image.alt}`}`}
                size="sm"
                intent="delete-image"
                hiddenFields={{ image_id: String(image.id) }}
                confirmation="Usunąć to zdjęcie?"
              />
            </li>
          ))}
        </ul>
      )}

      <Form
        method="post"
        encType="multipart/form-data"
        className="flex flex-col gap-4 border-hairline border-t pt-6 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="product-image" className="text-body-sm font-medium text-ink">
            Nowe zdjęcie
          </label>
          <Input
            id="product-image"
            type="file"
            name="image"
            required
            accept={ACCEPTED_IMAGE_TYPES}
            invalid={errors.image !== undefined}
            aria-describedby={errors.image === undefined ? undefined : "product-image-error"}
            className="py-2 file:mr-3 file:rounded-full file:border-0 file:bg-canvas-soft file:px-3 file:py-1 file:text-body-sm file:text-ink"
          />
          {errors.image !== undefined && (
            <p id="product-image-error" className="text-caption text-danger">
              {errors.image}
            </p>
          )}
        </div>
        <TextField label="Opis zdjęcia (alt)" name="alt" error={errors.alt} className="flex-1" />
        <SubmitButton intent="upload-image" pendingLabel="Wysyłanie…" variant="secondary">
          Dodaj zdjęcie
        </SubmitButton>
      </Form>
    </Card>
  );
}
