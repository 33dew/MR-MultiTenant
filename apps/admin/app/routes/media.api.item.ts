import { isApiError } from "@multitenant/api-client";
import { isSameOrigin } from "@multitenant/session";
import { data } from "react-router";

import { adminOf, notFound, orRouteError } from "~/lib/admin.server";
import { deleteMedia, updateMedia } from "~/media/media.server";

import type { Route } from "./+types/media.api.item";

export type MediaItemResult =
  | { ok: true; item?: Awaited<ReturnType<typeof updateMedia>> }
  | { ok: false; message: string };

function mediaId(value: string): number {
  return /^[1-9]\d{0,17}$/.test(value) ? Number(value) : notFound();
}

async function altFrom(request: Request): Promise<string | null> {
  const body: unknown = await request.json().catch(() => null);

  return typeof body === "object" && body !== null && "alt" in body && typeof body.alt === "string"
    ? body.alt.trim().slice(0, 255)
    : null;
}

export async function action({ context, params, request, url }: Route.ActionArgs) {
  if (!isSameOrigin(request, url)) {
    throw data(null, { status: 403, statusText: "Forbidden" });
  }

  const { api } = adminOf(context);
  const id = mediaId(params.id);

  try {
    if (request.method === "PATCH") {
      const alt = await altFrom(request);

      if (alt === null) {
        return data<MediaItemResult>(
          { ok: false, message: "Brak opisu zdjęcia." },
          { status: 422 },
        );
      }

      return { ok: true, item: await updateMedia(api, id, { alt }) } satisfies MediaItemResult;
    }

    if (request.method === "DELETE") {
      await orRouteError(deleteMedia(api, id));

      return { ok: true } satisfies MediaItemResult;
    }
  } catch (error) {
    if (isApiError(error, 409) || isApiError(error, 422)) {
      return data<MediaItemResult>({ ok: false, message: error.message }, { status: error.status });
    }

    throw error;
  }

  throw data(null, { status: 405, statusText: "Method Not Allowed" });
}
