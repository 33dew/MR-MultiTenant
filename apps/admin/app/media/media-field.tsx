import type { BlockMedia } from "@multitenant/blocks";
import { Button, ProductImage } from "@multitenant/ui";
import type { CustomField } from "@puckeditor/core";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { fetchMedia } from "./media-client";
import { type MediaItem, thumbnailUrl } from "./media-data";
import { MediaPicker } from "./media-picker";

export interface MediaThumb {
  id: number;
  url: string | null;
  alt: string;
}

interface MediaCache {
  thumbs: ReadonlyMap<number, MediaThumb>;
  remember: (items: readonly MediaThumb[]) => void;
}

const MediaCacheContext = createContext<MediaCache>({ thumbs: new Map(), remember: () => {} });

export function thumbOf(item: MediaItem | BlockMedia): MediaThumb {
  return { id: item.id, url: thumbnailUrl(item), alt: item.alt };
}

export function MediaCacheProvider({
  initial,
  children,
}: {
  initial: Readonly<Record<string, BlockMedia>>;
  children: ReactNode;
}) {
  const [thumbs, setThumbs] = useState<ReadonlyMap<number, MediaThumb>>(
    () => new Map(Object.values(initial).map((media) => [media.id, thumbOf(media)])),
  );
  const remember = useCallback((items: readonly MediaThumb[]) => {
    setThumbs((current) => {
      const next = new Map(current);

      for (const item of items) {
        next.set(item.id, item);
      }

      return next;
    });
  }, []);
  const value = useMemo(() => ({ thumbs, remember }), [thumbs, remember]);

  return <MediaCacheContext.Provider value={value}>{children}</MediaCacheContext.Provider>;
}

function useMediaThumb(id: number | null): MediaThumb | null | undefined {
  const { thumbs, remember } = useContext(MediaCacheContext);
  const thumb = id === null ? null : thumbs.get(id);
  const [missing, setMissing] = useState<number | null>(null);

  useEffect(() => {
    if (id === null || thumb !== undefined) {
      return;
    }

    const controller = new AbortController();

    fetchMedia({ ids: [id] }, controller.signal)
      .then(({ items }) => {
        if (items.length === 0) {
          setMissing(id);
        } else {
          remember(items.map(thumbOf));
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [id, thumb, remember]);

  if (id !== null && missing === id) {
    return null;
  }

  return thumb;
}

function MediaFieldControl({
  label,
  id,
  value,
  readOnly,
  onChange,
}: {
  label: string;
  id: string;
  value: number | null;
  readOnly: boolean;
  onChange: (value: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const { remember } = useContext(MediaCacheContext);
  const thumb = useMediaThumb(value);

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-xs font-semibold">
        {label}
      </span>
      <div className="flex items-center gap-2.5">
        <div className="size-14 shrink-0 overflow-hidden rounded-xs border border-line bg-sunk">
          {thumb?.url == null ? (
            <ProductImage tint={1} className="size-full rounded-none" />
          ) : (
            <img src={thumb.url} alt={thumb.alt} className="size-full object-cover" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-xs text-ink-2" aria-live="polite">
            {value === null
              ? "Brak zdjęcia"
              : thumb === null
                ? `Zdjęcie #${value} usunięto z biblioteki`
                : thumb === undefined
                  ? "Wczytywanie…"
                  : thumb.alt || `Zdjęcie #${value}`}
          </span>
          <div className="flex gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={readOnly}
              aria-describedby={`${id}-label`}
              onClick={() => setOpen(true)}
            >
              {value === null ? "Wybierz" : "Zmień"}
            </Button>
            {value !== null && (
              <Button variant="ghost" size="sm" disabled={readOnly} onClick={() => onChange(null)}>
                Usuń
              </Button>
            )}
          </div>
        </div>
      </div>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={([item]) => {
          setOpen(false);

          if (item !== undefined) {
            remember([thumbOf(item)]);
            onChange(item.id);
          }
        }}
      />
    </div>
  );
}

export function mediaField(label: string): CustomField<number | null> {
  return {
    type: "custom",
    label,
    render: ({ id, value, onChange, readOnly, field }) => (
      <MediaFieldControl
        label={field.label ?? label}
        id={id}
        value={typeof value === "number" ? value : null}
        readOnly={readOnly === true}
        onChange={onChange}
      />
    ),
  };
}
