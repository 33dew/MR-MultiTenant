import {
  Badge,
  BrandScope,
  Button,
  StoreLogo,
  storePreset,
  storeThemeStyle,
} from "@multitenant/ui";

import type { SampleStore } from "./sample-stores";

function Preview({ store, scheme }: { store: SampleStore; scheme: "light" | "dark" }) {
  return (
    <div data-theme={scheme} className="flex flex-col gap-3 bg-bg p-4 text-ink">
      <StoreLogo name={store.name} preset={storePreset(store.theme.preset)} />
      <p className="text-sm text-ink-3">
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
    <BrandScope theme={store.theme} className="overflow-hidden border border-line bg-surface">
      <div className="grid grid-cols-2 divide-x divide-line">
        <Preview store={store} scheme="light" />
        <Preview store={store} scheme="dark" />
      </div>
      <div className="border-t border-line px-4 py-2.5">
        <p className="mono text-xs text-ink-3">{store.domain}</p>
        <code className="mono mt-1 block text-[0.6875rem] break-all text-ink-2">
          {overrides.map(([name, value]) => `${name}: ${value}`).join("; ")}
        </code>
      </div>
    </BrandScope>
  );
}
