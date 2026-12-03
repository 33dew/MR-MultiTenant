import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextField,
} from "@multitenant/ui";
import type { ReactNode } from "react";

import { colorTokens, radiusTokens, shadowTokens, spacingTokens, typeTokens } from "./tokens";

const orders = [
  { number: "MAIN-2026-000142", customer: "Anna Kowalska", status: "paid", total: "1 249,00 zł" },
  { number: "AUTO-2026-000037", customer: "Piotr Nowak", status: "pending", total: "89,90 zł" },
  { number: "MAIN-2026-000141", customer: "Ewa Zielińska", status: "shipped", total: "312,50 zł" },
  {
    number: "TOYS-2026-000009",
    customer: "Jan Wiśniewski",
    status: "cancelled",
    total: "45,00 zł",
  },
] as const;

const statusBadges = {
  paid: { tone: "success", label: "Opłacone" },
  pending: { tone: "warning", label: "Oczekuje" },
  shipped: { tone: "info", label: "Wysłane" },
  cancelled: { tone: "danger", label: "Anulowane" },
} as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-micro font-medium text-ink-mute uppercase">{title}</h2>
      {children}
    </section>
  );
}

export function Showcase() {
  return (
    <div className="flex flex-col gap-12">
      <Section title="Kolory">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colorTokens.map((token) => (
            <li key={token.name} className="flex flex-col gap-1.5">
              <span
                className={`h-12 rounded-md ring-1 ring-hairline ring-inset ${token.className}`}
              />
              <code className="font-mono text-caption text-ink-mute">{token.name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typografia">
        <ul className="flex flex-col gap-4">
          {typeTokens.map((token) => (
            <li key={token.name} className="flex flex-col gap-1">
              <code className="font-mono text-micro text-ink-mute">{token.name}</code>
              <span className={`truncate ${token.className}`}>{token.sample}</span>
            </li>
          ))}
          <li className="flex flex-col gap-1">
            <code className="font-mono text-micro text-ink-mute">tabular-nums</code>
            <span className="text-body tabular-nums">1 249,00 zł · 89,90 zł · 11 111,11 zł</span>
          </li>
        </ul>
      </Section>

      <Section title="Odstępy (siatka 4/8 px)">
        <ul className="flex flex-col gap-2">
          {spacingTokens.map((step) => (
            <li key={step} className="flex items-center gap-3">
              <code className="w-10 font-mono text-caption text-ink-mute">{step * 4}px</code>
              <span className="h-2 rounded-xs bg-accent" style={{ width: `${step * 4}px` }} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Promienie i cienie">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {radiusTokens.map((token) => (
            <div key={token.name} className="flex flex-col gap-1.5">
              <span
                className={`h-12 border border-hairline-strong bg-canvas-soft ${token.className}`}
              />
              <code className="font-mono text-caption text-ink-mute">{token.name}</code>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4">
          {shadowTokens.map((token) => (
            <div
              key={token.name}
              className={`flex h-20 items-end rounded-lg bg-surface-raised p-3 ${token.className}`}
            >
              <code className="font-mono text-caption text-ink-mute">{token.name}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Przyciski">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Dodaj do koszyka</Button>
          <Button variant="secondary">Zapisz szkic</Button>
          <Button variant="ghost">Anuluj</Button>
          <Button variant="danger">Usuń produkt</Button>
          <Button disabled>Niedostępne</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Mały</Button>
          <Button size="sm" variant="secondary">
            Mały drugorzędny
          </Button>
          <Button size="sm" variant="ghost">
            Mały ghost
          </Button>
        </div>
      </Section>

      <Section title="Pola formularza">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nazwa produktu" placeholder="Uchwyt na telefon" />
          <TextField label="E-mail" type="email" hint="Wyślemy na niego potwierdzenie." />
          <TextField label="Cena" defaultValue="-5" error="Cena musi być dodatnia." />
          <TextField label="SKU" defaultValue="PH-001" disabled />
        </div>
        <Input aria-label="Szukaj" placeholder="Szukaj zamówień…" />
      </Section>

      <Section title="Etykiety">
        <div className="flex flex-wrap gap-2">
          <Badge>Szkic</Badge>
          <Badge tone="accent">Nowość</Badge>
          <Badge tone="success">Opłacone</Badge>
          <Badge tone="warning">Oczekuje</Badge>
          <Badge tone="danger">Anulowane</Badge>
          <Badge tone="info">Wysłane</Badge>
        </div>
      </Section>

      <Section title="Karty">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardTitle>Przychód (7 dni)</CardTitle>
            <CardDescription>Wszystkie sklepy</CardDescription>
            <p className="mt-4 text-display-md tabular-nums">18 420,50 zł</p>
          </Card>
          <Card elevation="raised">
            <CardTitle>Zamówienia</CardTitle>
            <CardDescription>Do realizacji dziś</CardDescription>
            <p className="mt-4 text-display-md tabular-nums">12</p>
          </Card>
          <Card tone="warm" padding="lg">
            <CardTitle>Druk na zamówienie</CardTitle>
            <CardDescription>Ciepła karta jako przerywnik między sekcjami.</CardDescription>
          </Card>
          <Card tone="inverse" padding="lg" elevation="floating">
            <CardTitle>Karta odwrócona</CardTitle>
            <CardDescription>Wyróżniona oferta lub podsumowanie.</CardDescription>
          </Card>
        </div>
      </Section>

      <Section title="Tabela">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Numer</TableHeaderCell>
              <TableHeaderCell>Klient</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell numeric>Suma</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.number}>
                <TableCell className="font-mono text-caption">{order.number}</TableCell>
                <TableCell>{order.customer}</TableCell>
                <TableCell>
                  <Badge tone={statusBadges[order.status].tone}>
                    {statusBadges[order.status].label}
                  </Badge>
                </TableCell>
                <TableCell numeric>{order.total}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </div>
  );
}
