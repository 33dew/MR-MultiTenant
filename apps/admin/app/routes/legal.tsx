import {
  Badge,
  type BadgeMark,
  type BadgeTone,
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
import { listLegal } from "~/legal/legal.server";
import {
  LEGAL_STOREFRONT_PATHS,
  type LegalState,
  type LegalVersion,
  legalEditorHref,
  legalState,
} from "~/legal/legal-data";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { formatDate } from "~/lib/format";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/legal";

export const handle = section("Dokumenty prawne", "/legal");

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const documents =
    store === null ? null : await orRouteError(listLegal(api, store.id, request.signal));

  return {
    store: store === null ? null : { id: store.id, name: store.name },
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
    documents,
  };
}

export function meta() {
  return [{ title: pageTitle("Dokumenty prawne") }];
}

const states: Record<LegalState, { label: string; tone: BadgeTone; mark: BadgeMark }> = {
  missing: { label: "Brak", tone: "neutral", mark: "hollow" },
  template: { label: "Szablon do uzupełnienia", tone: "warning", mark: "half" },
  current: { label: "Uzupełniony", tone: "success", mark: "dot" },
};

function VersionCell({ version }: { version: LegalVersion | null }) {
  return version === null ? (
    <span className="text-ink-3">—</span>
  ) : (
    <span className="whitespace-nowrap">
      <span className="mono text-xs">v{version.version}</span> od{" "}
      {formatDate(version.effective_from)}
    </span>
  );
}

export default function Legal({ loaderData }: Route.ComponentProps) {
  const { store, stores, documents } = loaderData;

  return (
    <>
      <PageHeader
        title="Dokumenty prawne"
        description={
          store === null
            ? "Regulamin, polityki i informacje dla klientów, osobno dla każdego sklepu."
            : `Dokumenty sklepu „${store.name}”. Każda zmiana to nowa wersja z datą wejścia w życie.`
        }
      />
      <StoreTabs stores={stores} storeId={store?.id ?? null} label="Dokumenty sklepu" />

      {store === null || documents === null ? (
        <EmptyState title="Wybierz sklep">
          Każdy sklep ma własny regulamin i polityki. Wybierz sklep powyżej, aby zobaczyć jego
          dokumenty.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto border border-line bg-surface">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Dokument</TableHeaderCell>
                <TableHeaderCell>Adres</TableHeaderCell>
                <TableHeaderCell>Stan</TableHeaderCell>
                <TableHeaderCell>Obowiązuje</TableHeaderCell>
                <TableHeaderCell>Zapowiedziana</TableHeaderCell>
                <TableHeaderCell>
                  <span className="sr-only">Akcje</span>
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {documents.map((document) => {
                const state = states[legalState(document)];
                const title = document.current?.title ?? document.default_title;

                return (
                  <TableRow key={document.type} className="last:[&>td]:border-0">
                    <TableCell>
                      <Link
                        to={legalEditorHref(store.id, document.type)}
                        className="font-semibold no-underline hover:underline"
                      >
                        {title}
                      </Link>
                    </TableCell>
                    <TableCell className="mono text-xs text-ink-2">
                      {LEGAL_STOREFRONT_PATHS[document.type]}
                    </TableCell>
                    <TableCell>
                      <Badge tone={state.tone} mark={state.mark}>
                        {state.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-2 tabular-nums">
                      <VersionCell version={document.current} />
                    </TableCell>
                    <TableCell className="text-ink-2 tabular-nums">
                      <VersionCell version={document.upcoming} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        to={legalEditorHref(store.id, document.type)}
                        aria-label={`Edytuj: ${title}`}
                        className={buttonClassName({ variant: "secondary", size: "sm" })}
                      >
                        {document.current === null && document.upcoming === null
                          ? "Utwórz"
                          : "Edytuj"}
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
