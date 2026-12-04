import { pageTitleClassName } from "~/components/page-header";
import { panelTitleClassName } from "~/components/panel";
import { pageTitle } from "~/navigation";
import { sampleStores } from "~/styleguide/sample-stores";
import { Showcase } from "~/styleguide/showcase";
import { StorePreview } from "~/styleguide/store-preview";

export function meta() {
  return [{ title: pageTitle("Design system") }];
}

export default function Styleguide() {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-12 px-4 py-10 sm:px-6">
      <header className="flex max-w-prose flex-col gap-2">
        <p className="eyebrow text-ink-3">Design system</p>
        <h1 className={pageTitleClassName}>Tokeny i komponenty</h1>
        <p className="text-ink-2">
          Wspólny pakiet <code className="mono">@multitenant/ui</code> dla sklepu i panelu. Zasady w{" "}
          <code className="mono">docs/DESIGN.md</code>.
        </p>
      </header>

      <section aria-labelledby="themes-title" className="flex flex-col gap-4">
        <h2 id="themes-title" className={panelTitleClassName}>
          Motyw per sklep
        </h2>
        <p className="max-w-prose text-ink-2">
          Styl sklepu ustawia typografię, promienie i obrysy, a akcent trafia do zmiennych CSS.
          Kolory tekstu na akcencie i tekstu w kolorze akcentu są dobierane tak, by miały kontrast
          co najmniej 4,5:1.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {sampleStores.map((store) => (
            <StorePreview key={store.slug} store={store} />
          ))}
        </div>
      </section>

      <section aria-labelledby="schemes-title" className="flex flex-col gap-4">
        <h2 id="schemes-title" className={panelTitleClassName}>
          Tryb jasny i ciemny
        </h2>
        <div className="grid gap-4 xl:grid-cols-2">
          {(["light", "dark"] as const).map((scheme) => (
            <div
              key={scheme}
              data-theme={scheme}
              className="flex flex-col gap-6 border border-line bg-bg p-5 text-ink sm:p-6"
            >
              <p className="text-sm font-semibold">{scheme === "light" ? "Jasny" : "Ciemny"}</p>
              <Showcase />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
