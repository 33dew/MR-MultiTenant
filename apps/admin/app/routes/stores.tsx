import {
  Badge,
  buttonClassName,
  PlusIcon,
  storePreset,
  storePresetDetails,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link, Outlet, useParams } from "react-router";

import { PageHeader } from "~/components/page-header";
import { StoreSwatch } from "~/components/store-dot";
import { adminOf } from "~/lib/admin.server";
import { storeAccent } from "~/lib/color";
import { section } from "~/lib/crumbs";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/stores";

export const handle = section("Sklepy", "/stores");

export function loader({ context }: Route.LoaderArgs) {
  return { stores: adminOf(context).stores };
}

export function meta() {
  return [{ title: pageTitle("Sklepy") }];
}

export default function Stores({ loaderData }: Route.ComponentProps) {
  const { stores } = loaderData;
  const params = useParams();

  return (
    <>
      <PageHeader
        title="Sklepy"
        count={<span className="mono">{stores.length}</span>}
        actions={
          <Link to="/stores/new" className={buttonClassName({ variant: "secondary", size: "sm" })}>
            <PlusIcon size={16} />
            Nowy sklep
          </Link>
        }
      />

      <div className="overflow-x-auto border border-line bg-surface">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Sklep</TableHeaderCell>
              <TableHeaderCell>Domeny</TableHeaderCell>
              <TableHeaderCell>Akcent</TableHeaderCell>
              <TableHeaderCell>Styl</TableHeaderCell>
              <TableHeaderCell>Rola</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {stores.map((store) => {
              const selected = params.id === String(store.id);
              const domains = store.domains ?? [];
              const primary = domains.find((domain) => domain.is_primary) ?? domains[0];

              return (
                <TableRow
                  key={store.id}
                  className={selected ? "bg-sunk last:[&>td]:border-0" : "last:[&>td]:border-0"}
                >
                  <TableCell>
                    <Link
                      to={`/stores/${store.id}`}
                      aria-current={selected ? "page" : undefined}
                      className="font-semibold no-underline hover:underline aria-[current=page]:font-[650]"
                    >
                      {store.name}
                    </Link>
                  </TableCell>
                  <TableCell className="mono text-xs whitespace-nowrap">
                    {primary === undefined ? (
                      <span className="text-ink-3">—</span>
                    ) : (
                      <>
                        {primary.host}
                        {domains.length > 1 && (
                          <span className="text-ink-3"> +{domains.length - 1}</span>
                        )}
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5">
                      <StoreSwatch theme={store.theme} />
                      <span className="mono text-xs">{storeAccent(store.theme)}</span>
                    </span>
                  </TableCell>
                  <TableCell className="text-ink-2">
                    {storePresetDetails[storePreset(store.theme.preset)].label}
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-wrap gap-1.5">
                      {store.is_primary && (
                        <Badge tone="neutral" mark="none">
                          Sklep główny
                        </Badge>
                      )}
                      {!store.is_active && (
                        <Badge tone="warning" mark="square">
                          Nieaktywny
                        </Badge>
                      )}
                      {store.is_active && !store.is_primary && (
                        <span className="text-ink-3">—</span>
                      )}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Outlet />
    </>
  );
}
