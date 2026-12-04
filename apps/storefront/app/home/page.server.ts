import { isApiError, unwrap } from "@multitenant/api-client";
import {
  type BlockData,
  collectBlockSources,
  defaultHomePage,
  loadBlockData,
  normalizePage,
  type PageDocument,
} from "@multitenant/blocks";
import { storeThemePreset } from "@multitenant/ui";

import type { StorefrontApi } from "~/lib/api.server";
import type { StorefrontRequest } from "~/store/storefront.server";

export const HOME_PAGE_SLUG = "home";

export interface HomePage {
  title: string | null;
  page: PageDocument;
  data: BlockData;
}

async function publishedPage(api: StorefrontApi, slug: string, signal: AbortSignal) {
  try {
    const { data: page } = await unwrap(
      api.GET("/v1/pages/{slug}", { params: { path: { slug } }, signal }),
    );

    return page;
  } catch (error) {
    if (isApiError(error, 404)) {
      return null;
    }

    throw error;
  }
}

export async function loadHomePage(
  { api, store, categories }: Pick<StorefrontRequest, "api" | "store" | "categories">,
  signal: AbortSignal,
): Promise<HomePage> {
  const preset = storeThemePreset(store.theme);
  const published = await publishedPage(api, HOME_PAGE_SLUG, signal);
  const page = published === null ? defaultHomePage(preset) : normalizePage(published.published);
  const data = await loadBlockData(api, collectBlockSources(page), {
    preset,
    locale: store.locale,
    signal,
    categories,
    onSourceError: (source, error) =>
      console.error(`Home page block source failed: ${source}`, error),
  });

  return { title: published?.title ?? null, page, data };
}
