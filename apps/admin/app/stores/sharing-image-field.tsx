import type { Schemas } from "@multitenant/api-client";
import { Button, FieldError, FieldHint } from "@multitenant/ui";
import { useId, useState } from "react";

import { useHydrated } from "~/lib/use-hydrated";
import { type MediaItem, thumbnailUrl } from "~/media/media-data";
import { MediaPicker } from "~/media/media-picker";

export const SHARING_IMAGE_MIN_WIDTH = 1200;

type SharingImage = Pick<Schemas["SharingImageResource"], "id" | "url" | "width" | "alt">;

export function sharingImageOf(item: MediaItem): SharingImage {
  return { id: item.id, url: thumbnailUrl(item), width: item.width, alt: item.alt };
}

export function sharingImageWarning(image: Pick<SharingImage, "width"> | null): string | null {
  if (image === null || image.width === null || image.width >= SHARING_IMAGE_MIN_WIDTH) {
    return null;
  }

  return `Obraz ma ${image.width} px szerokości. Serwisy społecznościowe pokażą go ostrzej, gdy ma co najmniej ${SHARING_IMAGE_MIN_WIDTH} px.`;
}

export interface SharingImageFieldProps {
  storeName: string;
  initial: SharingImage | null;
  hasLogo: boolean;
  error: string | undefined;
}

export function SharingImageField({ storeName, initial, hasLogo, error }: SharingImageFieldProps) {
  const hydrated = useHydrated();
  const messageId = useId();
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState(initial);
  const warning = sharingImageWarning(image);
  const fallback = hasLogo
    ? "Bez obrazu sklep użyje logo."
    : "Bez obrazu linki nie będą miały podglądu.";

  return (
    <fieldset
      aria-describedby={messageId}
      className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0"
    >
      <legend className="mb-1.5 p-0 text-xs font-semibold">
        Obraz do udostępnień <span className="font-normal text-ink-3">(opcjonalnie)</span>
      </legend>
      <input type="hidden" name="og_image_media_id" value={image?.id ?? ""} />
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex aspect-[1200/630] w-44 items-center justify-center overflow-hidden rounded-xs border border-line bg-sunk">
          {image?.url == null ? (
            <span className="px-3 text-center text-xs text-ink-3">
              {image === null ? "Brak obrazu" : "Brak podglądu"}
            </span>
          ) : (
            <img src={image.url} alt={image.alt} className="size-full object-cover" />
          )}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <Button variant="secondary" size="sm" disabled={!hydrated} onClick={() => setOpen(true)}>
            {image === null ? "Wybierz z biblioteki" : "Zmień obraz"}
          </Button>
          {hydrated && image !== null && (
            <Button variant="ghost" size="sm" onClick={() => setImage(null)}>
              Usuń obraz
            </Button>
          )}
        </div>
      </div>
      {error !== undefined ? (
        <FieldError id={messageId}>{error}</FieldError>
      ) : (
        <FieldHint id={messageId}>
          {warning ??
            `Podgląd linku w mediach społecznościowych, najlepiej 1200×630 px. ${fallback}`}
        </FieldHint>
      )}
      <MediaPicker
        open={open}
        title={`Obraz do udostępnień: ${storeName}`}
        confirmLabel="Użyj obrazu"
        onClose={() => setOpen(false)}
        onSelect={([item]) => {
          setOpen(false);

          if (item !== undefined) {
            setImage(sharingImageOf(item));
          }
        }}
      />
    </fieldset>
  );
}
