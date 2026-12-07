import { createApiClient } from "@multitenant/api-client";
import {
  type BlockData,
  type BlockSources,
  blockMediaById,
  emptyBlockData,
  loadBlockData,
  type SourceMedia,
} from "@multitenant/blocks";
import { requiredEnv } from "@multitenant/session/server";
import { storeThemePreset } from "@multitenant/ui";

import type { AdminStore } from "~/lib/admin-data";

const baseUrl = requiredEnv("API_URL");

function storefrontApi(host: string, request: Request) {
  return createApiClient<"X-Store-Domain">({
    baseUrl,
    scope: { "X-Store-Domain": host },
    headers: { "X-Forwarded-For": request.headers.get("X-Forwarded-For") ?? undefined },
  });
}

function primaryHost(store: AdminStore): string | null {
  const domains = store.domains ?? [];

  return (domains.find((domain) => domain.is_primary) ?? domains[0])?.host ?? null;
}

export type MediaLoader = (ids: readonly number[]) => Promise<readonly SourceMedia[]>;

export async function previewBlockData(
  store: AdminStore,
  sources: BlockSources,
  request: Request,
  media: MediaLoader,
): Promise<BlockData> {
  const preset = storeThemePreset({ preset: store.theme.preset });
  const host = primaryHost(store);

  if (host === null) {
    const items = sources.media.length === 0 ? [] : await media(sources.media);

    return {
      ...emptyBlockData,
      preset,
      locale: store.locale,
      media: blockMediaById(items),
    };
  }

  return loadBlockData(storefrontApi(host, request), sources, {
    preset,
    locale: store.locale,
    signal: request.signal,
    media,
    onSourceError: (source, error) => console.error(`Page preview source failed: ${source}`, error),
  });
}
