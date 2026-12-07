import { isApiError } from "@multitenant/api-client";
import { isSameOrigin } from "@multitenant/session";
import { data } from "react-router";

import { adminOf, orRouteError } from "~/lib/admin.server";
import { fieldErrors } from "~/lib/form-errors";
import { listMedia, mediaByIds, uploadedFiles, uploadMedia } from "~/media/media.server";
import { MEDIA_MAX_FILES, parseMediaFilters, parseMediaIds } from "~/media/media-data";

import type { Route } from "./+types/media.api";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api } = adminOf(context);
  const ids = parseMediaIds(url.searchParams.getAll("ids"));

  if (ids.length > 0) {
    const items = await orRouteError(mediaByIds(api, ids, request.signal));

    return { items, meta: { current_page: 1, last_page: 1, total: items.length } };
  }

  return orRouteError(listMedia(api, parseMediaFilters(url.searchParams), request.signal));
}

export async function action({ context, request, url }: Route.ActionArgs) {
  if (request.method !== "POST" || !isSameOrigin(request, url)) {
    throw data(null, { status: 403, statusText: "Forbidden" });
  }

  const files = uploadedFiles(await request.formData());

  if (files.length === 0 || files.length > MEDIA_MAX_FILES) {
    return data(
      { ok: false as const, message: `Wybierz od 1 do ${MEDIA_MAX_FILES} zdjęć.`, errors: {} },
      { status: 422 },
    );
  }

  try {
    return { ok: true as const, items: await uploadMedia(adminOf(context).api, files) };
  } catch (error) {
    if (isApiError(error, 422)) {
      return data(
        { ok: false as const, message: error.message, errors: fieldErrors(error.validationErrors) },
        { status: 422 },
      );
    }

    throw error;
  }
}
