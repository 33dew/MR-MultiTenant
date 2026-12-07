import { isApiError, unwrap } from "@multitenant/api-client";

import type { AdminApi } from "~/lib/api.server";

import type { LegalDocument, LegalDraft, LegalHistory, LegalStatus, LegalType } from "./legal-data";

export async function listLegal(
  api: AdminApi,
  storeId: number,
  signal: AbortSignal,
): Promise<LegalStatus[]> {
  const { data } = await unwrap(
    api.GET("/v1/admin/stores/{store}/legal", { params: { path: { store: storeId } }, signal }),
  );

  return data;
}

export async function getLegalHistory(
  api: AdminApi,
  storeId: number,
  type: LegalType,
  signal: AbortSignal,
): Promise<LegalHistory> {
  const { data } = await unwrap(
    api.GET("/v1/admin/stores/{store}/legal/{type}", {
      params: { path: { store: storeId, type } },
      signal,
    }),
  );

  return data;
}

export async function getLegalVersion(
  api: AdminApi,
  storeId: number,
  type: LegalType,
  version: number,
  signal: AbortSignal,
): Promise<LegalDocument | null> {
  try {
    const { data } = await unwrap(
      api.GET("/v1/admin/stores/{store}/legal/{type}/versions/{version}", {
        params: { path: { store: storeId, type, version } },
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

export async function publishLegal(
  api: AdminApi,
  storeId: number,
  type: LegalType,
  draft: LegalDraft,
): Promise<LegalDocument> {
  const { data } = await unwrap(
    api.POST("/v1/admin/stores/{store}/legal/{type}", {
      params: { path: { store: storeId, type } },
      body: {
        title: draft.title,
        body: draft.body,
        effective_from: draft.effectiveFrom,
        version: draft.version,
      },
    }),
  );

  return data;
}

export async function previewLegal(api: AdminApi, body: string): Promise<string> {
  const { html } = await unwrap(api.POST("/v1/admin/legal/preview", { body: { body } }));

  return html;
}
