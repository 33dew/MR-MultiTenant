import { createApiClient } from "@multitenant/api-client";
import {
  type BlockData,
  type BlockSources,
  emptyBlockData,
  loadBlockData,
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

export async function previewBlockData(
  store: AdminStore,
  sources: BlockSources,
  request: Request,
): Promise<BlockData> {
  const preset = storeThemePreset({ preset: store.theme.preset });
  const host = primaryHost(store);

  if (host === null) {
    return { ...emptyBlockData, preset, locale: store.locale };
  }

  return loadBlockData(storefrontApi(host, request), sources, {
    preset,
    locale: store.locale,
    signal: request.signal,
    onSourceError: (source, error) => console.error(`Page preview source failed: ${source}`, error),
  });
}
