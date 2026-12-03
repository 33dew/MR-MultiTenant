import type { Route } from "./+types/home";

export function meta() {
  return [{ title: "Sklep" }];
}

export function loader({ request }: Route.LoaderArgs) {
  return { host: new URL(request.url).hostname };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-display-lg">Storefront</h1>
      <p className="mt-2 text-body text-ink-mute">{loaderData.host}</p>
    </main>
  );
}
