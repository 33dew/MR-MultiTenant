import {
  Alert,
  Availability,
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Input,
  OrderStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextField,
} from "@multitenant/ui";
import type { ReactNode } from "react";

import { colorTokens, radiusTokens, spacingTokens, typeTokens } from "./tokens";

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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="eyebrow text-ink-3">{title}</h2>
      {children}
    </section>
  );
}

export function Showcase() {
  return (
    <div className="flex flex-col gap-10">
      <Section title="Kolory">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colorTokens.map((token) => (
            <li key={token.name} className="flex flex-col gap-1.5">
              <span className={`h-10 ring-1 ring-line ring-inset ${token.className}`} />
              <code className="mono text-xs text-ink-3">{token.name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typografia">
        <ul className="flex flex-col gap-4">
          {typeTokens.map((token) => (
            <li key={token.name} className="flex flex-col gap-1">
              <code className="mono text-[0.6875rem] text-ink-3">{token.name}</code>
              <span className={`truncate ${token.className}`}>{token.sample}</span>
            </li>
          ))}
          <li className="flex flex-col gap-1">
            <code className="mono text-[0.6875rem] text-ink-3">tabular-nums</code>
            <span className="text-base tabular-nums">1 249,00 zł · 89,90 zł · 11 111,11 zł</span>
          </li>
        </ul>
      </Section>

      <Section title="Odstępy (siatka 4/8 px)">
        <ul className="flex flex-col gap-2">
          {spacingTokens.map((step) => (
            <li key={step} className="flex items-center gap-3">
              <code className="mono w-10 text-xs text-ink-3">{step * 4}px</code>
              <span className="h-2 rounded-xs bg-accent" style={{ width: `${step * 4}px` }} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Promienie i cień">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {radiusTokens.map((token) => (
            <div key={token.name} className="flex flex-col gap-1.5">
              <span className={`h-10 border border-line-strong bg-sunk ${token.className}`} />
              <code className="mono text-xs text-ink-3">{token.name}</code>
            </div>
          ))}
          <div className="flex flex-col gap-1.5">
            <span className="h-10 bg-surface shadow-pop" />
            <code className="mono text-xs text-ink-3">shadow-pop</code>
          </div>
        </div>
      </Section>

      <Section title="Przyciski">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Dodaj do koszyka</Button>
          <Button variant="secondary">Zapisz szkic</Button>
          <Button variant="ghost">Anuluj</Button>
          <Button variant="ink">Filtruj</Button>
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

      <Section title="Etykiety i dostępność">
        <div className="flex flex-wrap gap-2">
          <Badge mark="hollow">Szkic</Badge>
          <Badge tone="accent">Nowość</Badge>
          <Badge tone="success">Opłacone</Badge>
          <Badge tone="warning">Oczekuje</Badge>
          <Badge tone="danger">Anulowane</Badge>
          <Badge tone="info">Wysłane</Badge>
        </div>
        <div className="flex flex-wrap gap-4">
          <Availability status="in">Dostępny</Availability>
          <Availability status="low">Ostatnie 2 sztuki</Availability>
          <Availability status="order">Na zamówienie · 3 dni</Availability>
          <Availability status="out">Niedostępny</Availability>
        </div>
      </Section>

      <Section title="Komunikaty">
        <Alert tone="success" title="Zapisano zmiany">
          Produkt jest widoczny w dwóch sklepach.
        </Alert>
        <Alert tone="warning" title="Ktoś zmienił to zamówienie">
          Odśwież, aby zobaczyć aktualny stan.
        </Alert>
        <Alert tone="danger" title="Nie zapisano zmian">
          Serwer nie odpowiedział. Twoje zmiany są nadal w formularzu.
        </Alert>
        <Alert tone="info">Kategorie są osobne dla każdego sklepu.</Alert>
      </Section>

      <Section title="Karty">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardTitle>Przychód (7 dni)</CardTitle>
            <CardDescription>Wszystkie sklepy</CardDescription>
            <p className="heading mt-4 text-h3 tabular-nums">18 420,50 zł</p>
          </Card>
          <Card elevation="floating">
            <CardTitle>Zamówienia</CardTitle>
            <CardDescription>Do realizacji dziś</CardDescription>
            <p className="heading mt-4 text-h3 tabular-nums">12</p>
          </Card>
          <Card tone="soft" padding="lg">
            <CardTitle>Druk na zamówienie</CardTitle>
            <CardDescription>Wyciszona karta jako przerywnik między sekcjami.</CardDescription>
          </Card>
          <Card tone="inverse" padding="lg">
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
                <TableCell className="mono text-xs">{order.number}</TableCell>
                <TableCell>{order.customer}</TableCell>
                <TableCell>
                  <OrderStatusBadge status={order.status} />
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
