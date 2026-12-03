import { Badge, BrandScope, Button, StoreLogo, storeThemeStyle } from "@multitenant/ui";

import type { SampleStore } from "./sample-stores";

function Preview({ store, scheme }: { store: SampleStore; scheme: "light" | "dark" }) {
  return (
    <div data-theme={scheme} className="flex flex-col gap-4 bg-canvas p-5 text-ink">
      <StoreLogo name={store.name} logoUrl={store.logoUrl} />
      <p className="text-body-sm text-ink-mute">
        Uchwyt na telefon · <span className="text-accent-text">PETG</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Do koszyka</Button>
        <Button size="sm" variant="secondary">
          Szczegóły
        </Button>
        <Badge tone="accent">Nowość</Badge>
      </div>
    </div>
  );
}

export function StorePreview({ store }: { store: SampleStore }) {
  const overrides = Object.entries(storeThemeStyle(store.theme));

  return (
    <BrandScope
      theme={store.theme}
      className="overflow-hidden rounded-lg border border-hairline bg-surface"
    >
      <div className="grid grid-cols-2 divide-x divide-hairline">
        <Preview store={store} scheme="light" />
        <Preview store={store} scheme="dark" />
      </div>
      <div className="border-t border-hairline px-5 py-3">
        <p className="text-caption text-ink-mute">{store.domain}</p>
        <code className="mt-1 block font-mono text-micro break-all text-ink-secondary">
          {overrides.length === 0
            ? "domyślny motyw z theme.css"
            : overrides.map(([name, value]) => `${name}: ${value}`).join("; ")}
        </code>
      </div>
    </BrandScope>
  );
}
