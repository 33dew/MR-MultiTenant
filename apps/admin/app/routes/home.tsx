import { Link } from "react-router";

export function meta() {
  return [{ title: "Panel administracyjny" }];
}

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-display-lg">Panel administracyjny</h1>
      <p className="mt-3 text-body text-ink-mute">
        <Link to="/styleguide" className="text-accent-text hover:underline">
          Design system
        </Link>
      </p>
    </main>
  );
}
