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
      <h1 className="text-3xl font-semibold">Storefront</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">{loaderData.host}</p>
    </main>
  );
}
