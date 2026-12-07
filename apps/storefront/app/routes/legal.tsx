import { RichText } from "@multitenant/ui";
import { data } from "react-router";
import { formatEffectiveDate, LEGAL_PATHS, legalTypeOfPath } from "~/legal/legal";
import { fetchLegalPage } from "~/legal/legal.server";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/legal";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const type = legalTypeOfPath(url.pathname);
  const { api, store } = storefrontOf(context);
  const page = type === null ? null : await fetchLegalPage(api, type, request.signal);

  if (type === null || page === null) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return { page, path: LEGAL_PATHS[type], locale: store.locale };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  return loaderData === undefined
    ? []
    : pageMeta(matches[0].loaderData?.store, {
        title: loaderData.page.title,
        path: loaderData.path,
      });
}

export default function LegalDocument({ loaderData }: Route.ComponentProps) {
  const { page, locale } = loaderData;

  return (
    <main className="shell flex flex-col gap-8 pt-6 pb-16 md:pt-10 md:pb-24">
      <header className="flex max-w-prose flex-col gap-3 border-b border-ink pb-5 md:pb-6">
        <h1 className="heading text-h2 md:text-h1">{page.title}</h1>
        <p className="mono text-xs text-ink-2">
          Wersja {page.version} · obowiązuje od {formatEffectiveDate(page.effective_from, locale)}
        </p>
      </header>
      {page.upcoming !== null && (
        <aside
          aria-labelledby="legal-upcoming"
          className="flex max-w-prose flex-col gap-2 border border-line bg-surface p-4 preset-zabawki:rounded-md preset-zabawki:border-2 preset-zabawki:border-ink"
        >
          <h2 id="legal-upcoming" className="text-sm font-semibold">
            Od {formatEffectiveDate(page.upcoming.effective_from, locale)} obowiązuje nowa wersja
          </h2>
          <details className="text-sm">
            <summary className="link cursor-pointer">
              Przeczytaj wersję {page.upcoming.version}
            </summary>
            <RichText html={page.upcoming.html} className="mt-4" />
          </details>
        </aside>
      )}
      <RichText as="article" html={page.html} />
    </main>
  );
}
