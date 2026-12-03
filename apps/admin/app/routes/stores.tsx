import {
  Badge,
  BrandScope,
  buttonClassName,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link } from "react-router";

import { PageHeader } from "~/components/page-header";
import { adminOf } from "~/lib/admin.server";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/stores";

export function loader({ context }: Route.LoaderArgs) {
  return { stores: adminOf(context).stores };
}

export function meta() {
  return [{ title: pageTitle("Sklepy") }];
}

export default function Stores({ loaderData }: Route.ComponentProps) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Sklepy"
        description="Sklepy, ich domeny, waluta, język i motyw."
        actions={
          <Link to="/stores/new" className={buttonClassName()}>
            Nowy sklep
          </Link>
        }
      />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Sklep</TableHeaderCell>
            <TableHeaderCell>Domeny</TableHeaderCell>
            <TableHeaderCell>Waluta i język</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loaderData.stores.map((store) => (
            <TableRow key={store.id}>
              <TableCell>
                <BrandScope
                  theme={{ accent: store.theme.accent, accentDark: store.theme.accent_dark }}
                  className="flex items-center gap-3"
                >
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-xs bg-accent" />
                  <Link
                    to={`/stores/${store.id}`}
                    className="font-medium text-ink underline-offset-4 hover:text-accent-text hover:underline"
                  >
                    {store.name}
                  </Link>
                </BrandScope>
                <p className="mt-0.5 pl-6 text-caption text-ink-mute">{store.slug}</p>
              </TableCell>
              <TableCell>
                <ul className="flex flex-col gap-0.5">
                  {(store.domains ?? []).map((domain) => (
                    <li
                      key={domain.id}
                      className={domain.is_primary ? "text-ink" : "text-ink-mute"}
                    >
                      {domain.host}
                    </li>
                  ))}
                </ul>
              </TableCell>
              <TableCell>
                {store.currency} · {store.locale}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  {store.is_primary && <Badge tone="accent">Główny</Badge>}
                  <Badge tone={store.is_active ? "success" : "neutral"}>
                    {store.is_active ? "Aktywny" : "Nieaktywny"}
                  </Badge>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
