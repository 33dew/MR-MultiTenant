import { useStorefront } from "~/store/use-storefront";

export default function Home() {
  const store = useStorefront();

  return (
    <main className="mx-auto w-full max-w-content px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-micro font-medium text-accent-text uppercase">Sklep internetowy</p>
      <h1 className="mt-3 max-w-3xl text-display-xl">{store.name}</h1>
      <p className="mt-4 max-w-2xl text-body-lg text-ink-secondary">
        Katalog produktów pojawi się tutaj wkrótce.
      </p>
    </main>
  );
}
