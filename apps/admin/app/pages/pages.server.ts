import { isApiError, type Schemas, unwrap } from "@multitenant/api-client";
import type { PageDocument } from "@multitenant/blocks";

import type { AdminApi } from "~/lib/api.server";

export type AdminPage = Schemas["App.Http.Resources.Admin.PageResource"];
export type PageSummary = Schemas["PageSummaryResource"];
export type SavePageBody = Schemas["SavePageRequest"];

export async function listPages(
  api: AdminApi,
  storeId: number,
  signal: AbortSignal,
): Promise<PageSummary[]> {
  const { data } = await unwrap(
    api.GET("/v1/admin/stores/{store}/pages", { params: { path: { store: storeId } }, signal }),
  );

  return data;
}

export async function findPage(
  api: AdminApi,
  storeId: number,
  slug: string,
  signal: AbortSignal,
): Promise<AdminPage | null> {
  try {
    const { data } = await unwrap(
      api.GET("/v1/admin/stores/{store}/pages/{slug}", {
        params: { path: { store: storeId, slug } },
        signal,
      }),
    );

    return data;
  } catch (error) {
    if (isApiError(error, 404)) {
      return null;
    }

    throw error;
  }
}

export interface PageDraft {
  title: string;
  version: number;
  data: PageDocument;
}

export async function savePage(
  api: AdminApi,
  storeId: number,
  slug: string,
  draft: PageDraft,
): Promise<AdminPage> {
  const { data } = await unwrap(
    api.PUT("/v1/admin/stores/{store}/pages/{slug}", {
      params: { path: { store: storeId, slug } },
      body: draft satisfies SavePageBody,
    }),
  );

  return data;
}

export async function publishPage(
  api: AdminApi,
  storeId: number,
  slug: string,
  version: number,
): Promise<AdminPage> {
  const { data } = await unwrap(
    api.POST("/v1/admin/stores/{store}/pages/{slug}/publish", {
      params: { path: { store: storeId, slug } },
      body: { version },
    }),
  );

  return data;
}

export async function unpublishPage(
  api: AdminApi,
  storeId: number,
  slug: string,
): Promise<AdminPage> {
  const { data } = await unwrap(
    api.DELETE("/v1/admin/stores/{store}/pages/{slug}/publish", {
      params: { path: { store: storeId, slug } },
    }),
  );

  return data;
}
