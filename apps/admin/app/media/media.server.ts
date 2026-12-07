import { unwrap } from "@multitenant/api-client";
import type { SourceMedia } from "@multitenant/blocks";

import type { AdminApi } from "~/lib/api.server";

import {
  MEDIA_PAGE_SIZE,
  type MediaFilters,
  type MediaItem,
  type MediaListResult,
  uploadBatches,
} from "./media-data";

export async function listMedia(
  api: AdminApi,
  filters: MediaFilters,
  signal: AbortSignal,
): Promise<MediaListResult> {
  const { data, meta } = await unwrap(
    api.GET("/v1/admin/media", {
      params: {
        query: {
          search: filters.search === "" ? undefined : filters.search,
          page: filters.page,
          per_page: MEDIA_PAGE_SIZE,
        },
      },
      signal,
    }),
  );

  return {
    items: data,
    meta: { current_page: meta.current_page, last_page: meta.last_page, total: meta.total },
  };
}

export async function mediaByIds(
  api: AdminApi,
  ids: readonly number[],
  signal: AbortSignal,
): Promise<MediaItem[]> {
  if (ids.length === 0) {
    return [];
  }

  const { data } = await unwrap(
    api.GET("/v1/admin/media", {
      params: { query: { "ids[]": [...ids], per_page: 100 } },
      signal,
    }),
  );

  return data;
}

export function mediaLoader(api: AdminApi, signal: AbortSignal) {
  return (ids: readonly number[]): Promise<SourceMedia[]> => mediaByIds(api, ids, signal);
}

export async function getMedia(api: AdminApi, id: number, signal: AbortSignal): Promise<MediaItem> {
  const { data } = await unwrap(
    api.GET("/v1/admin/media/{media}", { params: { path: { media: id } }, signal }),
  );

  return data;
}

async function uploadBatch(api: AdminApi, files: readonly File[]): Promise<MediaItem[]> {
  const body = new FormData();

  for (const file of files) {
    body.append("files[]", file);
  }

  const { data } = await unwrap(
    api.POST("/v1/admin/media", {
      body: { files: files.map((file) => file.name) },
      bodySerializer: () => body,
    }),
  );

  return data;
}

export async function uploadMedia(api: AdminApi, files: readonly File[]): Promise<MediaItem[]> {
  const items: MediaItem[] = [];

  for (const batch of uploadBatches(files)) {
    items.push(...(await uploadBatch(api, batch)));
  }

  return items;
}

export interface MediaChanges {
  alt?: string;
  focal_point?: { x: number; y: number } | null;
}

export async function updateMedia(
  api: AdminApi,
  id: number,
  changes: MediaChanges,
): Promise<MediaItem> {
  const { data } = await unwrap(
    api.PATCH("/v1/admin/media/{media}", {
      params: { path: { media: id } },
      body: { alt: changes.alt, focal_point: changes.focal_point ?? undefined },
      bodySerializer: () => JSON.stringify(changes),
    }),
  );

  return data;
}

export async function retryMedia(api: AdminApi, id: number): Promise<MediaItem> {
  const { data } = await unwrap(
    api.POST("/v1/admin/media/{media}/retry", { params: { path: { media: id } } }),
  );

  return data;
}

export async function deleteMedia(api: AdminApi, id: number): Promise<void> {
  await unwrap(api.DELETE("/v1/admin/media/{media}", { params: { path: { media: id } } }));
}

export function uploadedFiles(form: FormData): File[] {
  return form
    .getAll("files")
    .filter((value): value is File => value instanceof File && value.size > 0);
}
