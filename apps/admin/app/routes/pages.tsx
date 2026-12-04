import {
  Badge,
  buttonClassName,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link } from "react-router";

import { StoreTabs } from "~/categories/category-tree";
import { PageHeader } from "~/components/page-header";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { formatNumericDateTime } from "~/lib/format";
import { pageTitle } from "~/navigation";
import { defaultPageTitle, HOME_PAGE_SLUG, pageEditorHref, pageStatus } from "~/pages/page-status";
import { listPages, type PageSummary } from "~/pages/pages.server";

import type { Route } from "./+types/pages";

export const handle = section("Strony", "/pages");

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const pages =
    store === null ? null : await orRouteError(listPages(api, store.id, request.signal));

  return {
    store: store === null ? null : { id: store.id, name: store.name },
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
    pages,
  };
}

export function meta() {
  return [{ title: pageTitle("Strony") }];
}

type Row = { slug: string; page: PageSummary | null };

function rows(pages: readonly PageSummary[]): Row[] {
  const home = pages.find((page) => page.slug === HOME_PAGE_SLUG) ?? null;

  return [
    { slug: HOME_PAGE_SLUG, page: home },
    ...pages
      .filter((page) => page.slug !== HOME_PAGE_SLUG)
      .map((page) => ({ slug: page.slug, page })),
  ];
}

export default function Pages({ loaderData }: Route.ComponentProps) {
  const { store, stores, pages } = loaderData;

  return (
    <>
      <PageHeader
        title="Strony"
        description={
          store === null
            ? "Strony są osobne dla każdego sklepu."
            : `Strony sklepu „${store.name}”, budowane z bloków.`
        }
      />
      <StoreTabs stores={stores} storeId={store?.id ?? null} label="Strony sklepu" />

      {store === null || pages === null ? (
        <EmptyState title="Wybierz sklep">
          Każdy sklep ma własną stronę główną. Wybierz sklep powyżej, aby zobaczyć jego strony.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto border border-line bg-surface">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Strona</TableHeaderCell>
                <TableHeaderCell>Adres</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell numeric>Szkic</TableHeaderCell>
                <TableHeaderCell>Opublikowano</TableHeaderCell>
                <TableHeaderCell>
                  <span className="sr-only">Akcje</span>
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows(pages).map(({ slug, page }) => {
                const status = pageStatus(page);
                const title = page?.title ?? defaultPageTitle(slug);

                return (
                  <TableRow key={slug} className="last:[&>td]:border-0">
                    <TableCell>
                      <Link
                        to={pageEditorHref(store.id, slug)}
                        className="font-semibold no-underline hover:underline"
                      >
                        {title}
                      </Link>
                    </TableCell>
                    <TableCell className="mono text-xs text-ink-2">
                      /{slug === HOME_PAGE_SLUG ? "" : slug}
                    </TableCell>
                    <TableCell>
                      <Badge tone={status.tone} mark={status.mark}>
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell numeric className="mono text-xs">
                      {page === null ? "—" : `v${page.version}`}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-ink-2 tabular-nums">
                      {page?.published_at == null ? "—" : formatNumericDateTime(page.published_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        to={pageEditorHref(store.id, slug)}
                        aria-label={`Edytuj: ${title}`}
                        className={buttonClassName({ variant: "secondary", size: "sm" })}
                      >
                        {page === null ? "Utwórz" : "Edytuj"}
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
