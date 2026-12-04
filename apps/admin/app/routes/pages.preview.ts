import type { BlockData } from "@multitenant/blocks";

import { adminOf, notFound } from "~/lib/admin.server";
import { parseBlockSources } from "~/pages/block-sources";
import { PAGE_SLUG } from "~/pages/page-status";
import { previewBlockData } from "~/pages/preview-data.server";

import type { Route } from "./+types/pages.preview";

export type PreviewResult = { ok: true; data: BlockData } | { ok: false; message: string };

export async function action({ context, params, request }: Route.ActionArgs) {
  const store = adminOf(context).stores.find((item) => String(item.id) === params.storeId);

  if (store === undefined || !PAGE_SLUG.test(params.slug)) {
    notFound();
  }

  const sources = parseBlockSources(await request.json().catch(() => null));

  try {
    return {
      ok: true,
      data: await previewBlockData(store, sources, request),
    } satisfies PreviewResult;
  } catch (error) {
    console.error("Page preview failed", error);

    return {
      ok: false,
      message:
        "Nie udało się wczytać produktów i kategorii do podglądu. Twoje zmiany są nadal w edytorze.",
    } satisfies PreviewResult;
  }
}
