import type { Schemas } from "@multitenant/api-client";

export type MediaItem = Schemas["App.Http.Resources.Admin.MediaResource"];
export type MediaStatus = MediaItem["status"];

export const MEDIA_STATUS_LABELS: Record<MediaStatus, string> = {
  processing: "Przetwarzanie",
  ready: "Gotowe",
  failed: "Błąd przetwarzania",
};

export interface MediaPageMeta {
  current_page: number;
  last_page: number;
  total: number;
}

export interface MediaListResult {
  items: MediaItem[];
  meta: MediaPageMeta;
}

export interface MediaFilters {
  search: string;
  page: number;
}

export const MEDIA_PAGE_SIZE = 40;
export const MEDIA_MAX_FILES = 20;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
export const MEDIA_REQUEST_BYTES = 20 * 1024 * 1024;
export const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

const acceptedTypes = new Set(MEDIA_ACCEPT.split(","));

export function parseMediaFilters(params: URLSearchParams): MediaFilters {
  const page = params.get("page") ?? "";

  return {
    search: (params.get("q") ?? "").trim().slice(0, 100),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

export function parseMediaIds(values: readonly unknown[], limit = 100): number[] {
  const ids = values
    .map((value) =>
      typeof value === "string" && /^[1-9]\d{0,17}$/.test(value) ? Number(value) : 0,
    )
    .filter((id) => Number.isSafeInteger(id) && id > 0);

  return [...new Set(ids)].slice(0, limit);
}

export function fileProblem(file: Pick<File, "type" | "size" | "name">): string | null {
  if (!acceptedTypes.has(file.type)) {
    return `${file.name}: to nie jest zdjęcie JPG, PNG, WebP ani AVIF.`;
  }

  if (file.size > MEDIA_MAX_BYTES) {
    return `${file.name}: plik ma więcej niż 10 MB.`;
  }

  return null;
}

export function uploadBatches<T extends Pick<File, "size">>(
  files: readonly T[],
  maxBytes = MEDIA_REQUEST_BYTES,
): T[][] {
  const batches: T[][] = [];
  let current: T[] = [];
  let bytes = 0;

  for (const file of files) {
    if (current.length > 0 && bytes + file.size > maxBytes) {
      batches.push(current);
      current = [];
      bytes = 0;
    }

    current.push(file);
    bytes += file.size;
  }

  return current.length === 0 ? batches : [...batches, current];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function thumbnailUrl(item: Pick<MediaItem, "url" | "variants">): string | null {
  const [smallest] = [...item.variants].sort((a, b) => a.width - b.width);

  return smallest?.url ?? item.url;
}

export function isSelectable(item: Pick<MediaItem, "status">): boolean {
  return item.status === "ready";
}

export function mediaLabel(item: Pick<MediaItem, "alt" | "original_name">): string {
  return item.alt.trim() === "" ? item.original_name : item.alt;
}
