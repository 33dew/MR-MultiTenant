import { Button, cx, Input, PlusIcon } from "@multitenant/ui";
import { useState } from "react";
import { Form, useNavigation, useSubmit } from "react-router";

import { DeleteForm, SubmitButton } from "~/components/form-parts";
import { panelTitleClassName } from "~/components/panel";
import type { AdminProduct } from "~/lib/admin-data";
import type { FieldErrors } from "~/lib/form-errors";
import { useHydrated } from "~/lib/use-hydrated";
import { MEDIA_ACCEPT, MEDIA_MAX_FILES } from "~/media/media-data";
import { MediaPicker } from "~/media/media-picker";

function FieldError({ id, error }: { id: string; error: string | undefined }) {
  return error === undefined ? null : (
    <p id={id} className="text-xs font-semibold text-err">
      {error}
    </p>
  );
}

function LibraryPicker({ productName, error }: { productName: string; error: string | undefined }) {
  const [open, setOpen] = useState(false);
  const submit = useSubmit();
  const navigation = useNavigation();
  const attaching = navigation.formData?.get("intent") === "attach-images";

  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-3">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={attaching}
        onClick={() => setOpen(true)}
        className="self-start"
      >
        <PlusIcon size={14} />
        {attaching ? "Dodawanie…" : "Dodaj z biblioteki"}
      </Button>
      <FieldError id="product-images-error" error={error} />
      <MediaPicker
        open={open}
        multiple
        title={`Zdjęcia produktu: ${productName}`}
        confirmLabel="Dodaj do produktu"
        onClose={() => setOpen(false)}
        onSelect={(items) => {
          setOpen(false);

          if (items.length === 0) {
            return;
          }

          const form = new FormData();
          form.set("intent", "attach-images");

          for (const item of items) {
            form.append("media_ids", String(item.id));
          }

          void submit(form, { method: "post" });
        }}
      />
    </div>
  );
}

function UploadForm({ error }: { error: string | undefined }) {
  return (
    <Form
      method="post"
      encType="multipart/form-data"
      className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-end"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label htmlFor="product-images" className="text-xs font-semibold">
          Nowe zdjęcia{" "}
          <span className="font-normal text-ink-3">
            JPG, PNG, WebP lub AVIF, do 10 MB, maks. {MEDIA_MAX_FILES} naraz. Trafią też do
            biblioteki mediów.
          </span>
        </label>
        <Input
          id="product-images"
          type="file"
          name="files"
          multiple
          required
          accept={MEDIA_ACCEPT}
          invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : "product-images-error"}
          className="py-1 file:mr-3 file:h-6 file:rounded-xs file:border-0 file:bg-sunk file:px-2.5 file:text-xs file:text-ink"
        />
        <FieldError id="product-images-error" error={error} />
      </div>
      <SubmitButton intent="upload-images" pendingLabel="Wysyłanie…" variant="secondary" size="sm">
        Dodaj zdjęcia
      </SubmitButton>
    </Form>
  );
}

export interface ProductImagesProps {
  product: AdminProduct;
  errors: FieldErrors;
  className?: string;
}

export function ProductImages({ product, errors, className }: ProductImagesProps) {
  const images = [...(product.images ?? [])].sort((a, b) => a.position - b.position);
  const hydrated = useHydrated();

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
                {image.url !== null && (
                  <img src={image.url} alt={image.alt ?? ""} className="size-full object-cover" />
                )}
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

      {hydrated ? (
        <LibraryPicker productName={product.name} error={errors.media_ids ?? errors.files} />
      ) : (
        <UploadForm error={errors.files} />
      )}
    </section>
  );
}
