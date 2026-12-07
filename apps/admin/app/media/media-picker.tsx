import {
  Button,
  buttonClassName,
  CheckIcon,
  CloseIcon,
  cx,
  Dialog,
  Input,
  SearchIcon,
  TextField,
} from "@multitenant/ui";
import { useEffect, useId, useRef, useState } from "react";

import { fetchMedia, saveMediaAlt } from "./media-client";
import { formatBytes, isSelectable, type MediaItem, mediaLabel } from "./media-data";
import { MediaThumbnail } from "./media-thumbnail";
import { MediaUploader } from "./media-uploader";

export interface MediaPickerProps {
  open: boolean;
  multiple?: boolean;
  title?: string;
  confirmLabel?: string;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
}

const SEARCH_DELAY_MS = 300;
const REFRESH_DELAY_MS = 2000;

export function mergeItems(
  current: readonly MediaItem[],
  incoming: readonly MediaItem[],
): MediaItem[] {
  const seen = new Set(incoming.map((item) => item.id));

  return [...incoming, ...current.filter((item) => !seen.has(item.id))];
}

export function replaceItems(
  current: readonly MediaItem[],
  refreshed: readonly MediaItem[],
): MediaItem[] {
  const byId = new Map(refreshed.map((item) => [item.id, item]));

  return current.map((item) => byId.get(item.id) ?? item);
}

export function toggleSelection(
  selected: readonly MediaItem[],
  item: MediaItem,
  multiple: boolean,
): MediaItem[] {
  if (selected.some((entry) => entry.id === item.id)) {
    return selected.filter((entry) => entry.id !== item.id);
  }

  if (!isSelectable(item)) {
    return [...selected];
  }

  return multiple ? [...selected, item] : [item];
}

export function selectArrived(
  selected: readonly MediaItem[],
  arrived: readonly MediaItem[],
  multiple: boolean,
): MediaItem[] {
  const ready = arrived.filter(
    (item) => isSelectable(item) && !selected.some((entry) => entry.id === item.id),
  );

  if (multiple) {
    return [...selected, ...ready];
  }

  return selected.length === 0 ? ready.slice(0, 1) : [...selected];
}

function Details({ item, onSaved }: { item: MediaItem; onSaved: (item: MediaItem) => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [status, setStatus] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const result = await saveMediaAlt(item.id, alt);
    setSaving(false);

    if (result.ok) {
      onSaved(result.item);
      setStatus({ tone: "ok", text: "Zapisano opis." });
    } else {
      setStatus({ tone: "err", text: result.message });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex aspect-4/3 items-center justify-center overflow-hidden border border-line bg-sunk">
        {item.url === null ? (
          <MediaThumbnail item={item} />
        ) : (
          <img
            src={item.url}
            alt=""
            width={item.width ?? undefined}
            height={item.height ?? undefined}
            className="max-h-full max-w-full object-contain"
          />
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-ink-3">Plik</dt>
        <dd className="truncate" title={item.original_name}>
          {item.original_name}
        </dd>
        <dt className="text-ink-3">Wymiary</dt>
        <dd className="mono">
          {item.width === null || item.height === null ? "—" : `${item.width} × ${item.height}`}
        </dd>
        <dt className="text-ink-3">Rozmiar</dt>
        <dd className="mono">{formatBytes(item.size)}</dd>
      </dl>
      <TextField
        label="Opis zdjęcia (alt)"
        hint="Co widać na zdjęciu. Czytniki ekranu przeczytają ten tekst."
        value={alt}
        maxLength={255}
        onChange={(event) => {
          setAlt(event.target.value);
          setStatus(null);
        }}
      />
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          disabled={saving || alt.trim() === item.alt}
          onClick={() => void save()}
        >
          {saving ? "Zapisywanie…" : "Zapisz opis"}
        </Button>
        {status !== null && (
          <span
            role="status"
            className={cx("text-xs font-semibold", status.tone === "ok" ? "text-ok" : "text-err")}
          >
            {status.text}
          </span>
        )}
      </div>
    </div>
  );
}

export function MediaPicker({
  open,
  multiple = false,
  title = multiple ? "Wybierz zdjęcia" : "Wybierz zdjęcie",
  confirmLabel = multiple ? "Dodaj zaznaczone" : "Wybierz",
  onClose,
  onSelect,
}: MediaPickerProps) {
  const titleId = useId();
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const focused = items.find((item) => item.id === focusedId) ?? null;
  const awaiting = useRef(new Set<number>());
  const processingKey = items
    .filter((item) => item.status === "processing")
    .map((item) => item.id)
    .join(",");

  useEffect(() => {
    if (!open || processingKey === "") {
      return;
    }

    const ids = processingKey.split(",").map(Number);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchMedia({ ids }, controller.signal)
        .then(({ items: refreshed }) => {
          const settled = refreshed.filter(
            (item) => item.status !== "processing" && awaiting.current.has(item.id),
          );

          for (const item of settled) {
            awaiting.current.delete(item.id);
          }

          setItems((current) => replaceItems(current, refreshed));
          setSelected((current) => selectArrived(current, settled, multiple));
        })
        .catch(() => undefined);
    }, REFRESH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, processingKey, multiple]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const timer = setTimeout(() => setQuery(search), SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [open, search]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setFailed(false);

    fetchMedia({ search: query, page }, controller.signal)
      .then((result) => {
        setItems((current) => (page === 1 ? result.items : [...current, ...result.items]));
        setLastPage(result.meta.last_page);
        setTotal(result.meta.total);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [open, query, page]);

  useEffect(() => {
    if (!open) {
      awaiting.current.clear();
      setSelected([]);
      setFocusedId(null);
      setSearch("");
      setQuery("");
      setPage(1);
    }
  }, [open]);

  function uploaded(fresh: MediaItem[]) {
    setItems((current) => mergeItems(current, fresh));
    setTotal((count) => count + fresh.length);
    awaiting.current = new Set(
      fresh.filter((item) => item.status === "processing").map((item) => item.id),
    );
    setSelected((current) => selectArrived(multiple ? current : [], fresh, multiple));
    setFocusedId(fresh[0]?.id ?? null);
  }

  function saved(item: MediaItem) {
    setItems((current) => current.map((entry) => (entry.id === item.id ? item : entry)));
    setSelected((current) => current.map((entry) => (entry.id === item.id ? item : entry)));
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      initialFocus={searchRef}
      aria-labelledby={titleId}
      className="flex h-[min(46rem,calc(100dvh-2rem))] w-[min(68rem,calc(100vw-2rem))] flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <h2 id={titleId} className="text-[0.9375rem] font-[650]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij"
          className={buttonClassName({ variant: "ghost", size: "sm", icon: true })}
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-wrap overflow-auto">
        <div className="flex min-w-0 flex-[3_1_28rem] flex-col gap-3 p-4">
          <div className="relative">
            <label htmlFor={searchId} className="sr-only">
              Szukaj w bibliotece
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
            />
            <Input
              ref={searchRef}
              id={searchId}
              type="search"
              maxLength={100}
              value={search}
              placeholder="Nazwa pliku lub opis"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>
          <MediaUploader onUploaded={uploaded} />
          <p className="text-xs text-ink-2" aria-live="polite">
            {loading
              ? "Wczytywanie…"
              : failed
                ? "Nie udało się wczytać biblioteki."
                : `${total} ${total === 1 ? "zdjęcie" : "zdjęć"} w bibliotece`}
          </p>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2 p-0">
            {items.map((item) => {
              const isSelected = selected.some((entry) => entry.id === item.id);

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={mediaLabel(item)}
                    onClick={() => {
                      setSelected((current) => toggleSelection(current, item, multiple));
                      setFocusedId(item.id);
                    }}
                    onDoubleClick={() => {
                      if (!multiple && isSelectable(item)) {
                        onSelect([item]);
                      }
                    }}
                    className={cx(
                      "relative block aspect-square w-full cursor-pointer overflow-hidden border bg-sunk p-0",
                      isSelected
                        ? "border-ink outline-2 -outline-offset-3 outline-ink"
                        : "border-line",
                    )}
                  >
                    <MediaThumbnail item={item} />
                    {isSelected && (
                      <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-xs bg-ink text-bg">
                        <CheckIcon size={14} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {page < lastPage && (
            <Button
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={() => setPage((current) => current + 1)}
              className="self-center"
            >
              Wczytaj więcej
            </Button>
          )}
        </div>
        <aside
          aria-label="Szczegóły zdjęcia"
          className="flex min-w-0 flex-[1_1_16rem] flex-col border-l border-line p-4"
        >
          {focused === null ? (
            <p className="text-xs text-ink-2">Kliknij zdjęcie, aby zobaczyć szczegóły i opis.</p>
          ) : (
            <Details key={focused.id} item={focused} onSaved={saved} />
          )}
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2.5">
        <span className="text-xs text-ink-2">
          {selected.length === 0 ? "Nic nie zaznaczono" : `Zaznaczono: ${selected.length}`}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Anuluj
          </Button>
          <Button size="sm" disabled={selected.length === 0} onClick={() => onSelect(selected)}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
