import {
  Badge,
  buttonClassName,
  EmptyState,
  Input,
  SearchIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
} from "@multitenant/ui";
import { Form, useLocation, useSearchParams } from "react-router";

import { StoreTabs } from "~/categories/category-tree";
import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader } from "~/components/page-header";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { formatNumericDateTime } from "~/lib/format";
import { filterHref } from "~/lib/list-params";
import { pageTitle } from "~/navigation";
import { listSubscribers } from "~/newsletter/newsletter.server";
import {
  NEWSLETTER_STATUSES,
  type NewsletterSubscriber,
  newsletterExportHref,
  newsletterSources,
  newsletterStatuses,
  parseNewsletterFilters,
} from "~/newsletter/newsletter-data";

import type { Route } from "./+types/newsletter";

export const handle = section("Newsletter", "/newsletter");

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const filters = parseNewsletterFilters(url.searchParams);
  const list =
    store === null
      ? null
      : await orRouteError(listSubscribers(api, store.id, filters, request.signal));

  return {
    filters,
    store: store === null ? null : { id: store.id, name: store.name },
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
    list,
  };
}

export function meta() {
  return [{ title: pageTitle("Newsletter") }];
}

function subscribedAt(subscriber: NewsletterSubscriber): string {
  return formatNumericDateTime(
    subscriber.unsubscribed_at ?? subscriber.confirmed_at ?? subscriber.requested_at,
  );
}

export default function Newsletter({ loaderData }: Route.ComponentProps) {
  const { filters, store, stores, list } = loaderData;
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const count = (value: number) => (
    <span className="mono ml-1.5 text-xs font-normal text-ink-3">{value}</span>
  );
  const total =
    list === null ? 0 : list.counts.pending + list.counts.confirmed + list.counts.unsubscribed;

  return (
    <>
      <PageHeader
        title="Newsletter"
        count={list === null ? undefined : <span className="mono">{list.counts.confirmed}</span>}
        description={
          store === null
            ? "Subskrybenci newslettera, osobno dla każdego sklepu."
            : `Subskrybenci sklepu „${store.name}”. Wysyłaj tylko do potwierdzonych adresów.`
        }
        actions={
          store === null || list === null || total === 0 ? undefined : (
            <a
              href={newsletterExportHref(store.id, filters)}
              download
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              Eksportuj CSV
            </a>
          )
        }
      />
      <StoreTabs stores={stores} storeId={store?.id ?? null} label="Subskrybenci sklepu" />

      {store === null || list === null ? (
        <EmptyState title="Wybierz sklep">
          Każdy sklep ma własną listę subskrybentów. Wybierz sklep powyżej, aby ją zobaczyć.
        </EmptyState>
      ) : (
        <>
          <Tabs
            label="Status"
            className="overflow-x-auto whitespace-nowrap"
            items={[
              {
                href: filterHref(searchParams, "status", null),
                label: <>Wszyscy{count(total)}</>,
                current: filters.status === null,
              },
              ...NEWSLETTER_STATUSES.map((status) => ({
                href: filterHref(searchParams, "status", status),
                label: (
                  <>
                    {newsletterStatuses[status].label}
                    {count(list.counts[status])}
                  </>
                ),
                current: filters.status === status,
              })),
            ]}
          />

          <Form key={location.search} method="get" role="search" className="flex flex-wrap gap-2">
            {filters.status !== null && (
              <input type="hidden" name="status" value={filters.status} />
            )}
            <span className="relative min-w-0 flex-[1_1_16rem]">
              <label htmlFor="newsletter-search" className="sr-only">
                Szukaj po adresie e-mail
              </label>
              <SearchIcon
                size={16}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
              />
              <Input
                id="newsletter-search"
                type="search"
                name="q"
                maxLength={100}
                defaultValue={filters.search}
                placeholder="Adres e-mail"
                className="pl-8"
              />
            </span>
            <button type="submit" className={buttonClassName({ variant: "secondary", size: "sm" })}>
              Szukaj
            </button>
          </Form>

          {list.data.length === 0 ? (
            <EmptyState
              eyebrow="0 wyników"
              title={
                total === 0 && filters.search === ""
                  ? "Nikt jeszcze nie zapisał się na newsletter."
                  : "Brak subskrybentów spełniających kryteria."
              }
            />
          ) : (
            <div className="border border-line bg-surface">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>E-mail</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Źródło</TableHeaderCell>
                    <TableHeaderCell>Ostatnia zmiana</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {list.data.map((subscriber) => {
                    const status = newsletterStatuses[subscriber.status];

                    return (
                      <TableRow key={subscriber.id}>
                        <TableCell className="font-medium break-all">{subscriber.email}</TableCell>
                        <TableCell>
                          <Badge tone={status.tone} mark={status.mark}>
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-ink-2">
                          {newsletterSources[subscriber.source]}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-ink-2 tabular-nums">
                          {subscribedAt(subscriber)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <AdminPagination
                current={list.meta.current_page}
                last={list.meta.last_page}
                total={list.meta.total}
                from={list.meta.from}
                to={list.meta.to}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}
