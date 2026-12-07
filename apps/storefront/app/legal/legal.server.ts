import { isApiError, unwrap } from "@multitenant/api-client";

import type { StorefrontApi } from "~/lib/api.server";

import {
  type LegalDocumentLink,
  type LegalPage,
  type LegalType,
  legalDocumentLinks,
} from "./legal";

export async function fetchLegalLinks(
  api: StorefrontApi,
  signal: AbortSignal,
): Promise<LegalDocumentLink[]> {
  try {
    const { data } = await unwrap(api.GET("/v1/legal", { signal }));

    return legalDocumentLinks(data);
  } catch (error) {
    if (signal.aborted) {
      throw error;
    }

    console.error("Legal documents could not be loaded", error);

    return [];
  }
}

export async function fetchLegalPage(
  api: StorefrontApi,
  type: LegalType,
  signal: AbortSignal,
): Promise<LegalPage | null> {
  try {
    const { data } = await unwrap(
      api.GET("/v1/legal/{type}", { params: { path: { type } }, signal }),
    );

    return data;
  } catch (error) {
    if (isApiError(error, 404)) {
      return null;
    }

    throw error;
  }
}
