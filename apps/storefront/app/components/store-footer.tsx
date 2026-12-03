import type { Storefront } from "~/store/storefront";

export function StoreFooter({ store }: { store: Storefront }) {
  return (
    <footer className="border-t border-hairline bg-canvas-soft">
      <div className="mx-auto flex max-w-content flex-col gap-2 px-4 py-10 text-body-sm text-ink-mute sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          © <span className="text-ink">{store.name}</span>
        </p>
        <p>Ceny podane w {store.currency}</p>
      </div>
    </footer>
  );
}
