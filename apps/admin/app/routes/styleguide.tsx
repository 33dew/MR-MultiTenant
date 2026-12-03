import { pageTitle } from "~/navigation";
import { sampleStores } from "~/styleguide/sample-stores";
import { Showcase } from "~/styleguide/showcase";
import { StorePreview } from "~/styleguide/store-preview";

export function meta() {
  return [{ title: pageTitle("Design system") }];
}

export default function Styleguide() {
  return (
    <main className="mx-auto flex max-w-content flex-col gap-16 px-4 py-12 sm:px-6">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="text-micro font-medium text-accent-text uppercase">Design system</p>
        <h1 className="text-display-xl">Tokeny i komponenty</h1>
        <p className="text-body-lg text-ink-secondary">
          Wspólny pakiet <code className="font-mono text-body">@multitenant/ui</code> dla sklepu i
          panelu. Zasady w <code className="font-mono text-body">docs/DESIGN.md</code>.
        </p>
      </header>

      <section className="flex flex-col gap-6">
        <h2 className="text-display-md">Motyw per sklep</h2>
        <p className="max-w-2xl text-body text-ink-secondary">
          Akcent sklepu trafia do zmiennych CSS, a kolory tekstu na akcencie i tekstu w kolorze
          akcentu są dobierane tak, by miały kontrast co najmniej 4,5:1. Dane przykładowe, do czasu
          aż <code className="font-mono">GET /api/v1/store</code> zwróci motyw.
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          {sampleStores.map((store) => (
            <StorePreview key={store.slug} store={store} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-display-md">Tryb jasny i ciemny</h2>
        <div className="grid gap-6 xl:grid-cols-2">
          <div
            data-theme="light"
            className="rounded-xl border border-hairline bg-canvas p-6 text-ink sm:p-8"
          >
            <p className="mb-8 text-heading-sm">Jasny</p>
            <Showcase />
          </div>
          <div
            data-theme="dark"
            className="rounded-xl border border-hairline bg-canvas p-6 text-ink sm:p-8"
          >
            <p className="mb-8 text-heading-sm">Ciemny</p>
            <Showcase />
          </div>
        </div>
      </section>
    </main>
  );
}
