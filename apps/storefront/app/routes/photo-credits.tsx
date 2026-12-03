import { data } from "react-router";

import { pageMeta } from "~/catalogue/meta";
import { photoCredits } from "~/home/photos";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/photo-credits";

export function loader({ context }: Route.LoaderArgs) {
  if (!storefrontOf(context).store.isPrimary) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return null;
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, {
    title: "Zdjęcia poglądowe",
    description: "Autorzy i licencje zdjęć poglądowych na stronie głównej.",
  });
}

const linkClassName = "text-accent-text underline-offset-4 hover:underline";

export default function PhotoCredits() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-14 sm:px-6 sm:py-20">
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-display-lg">Zdjęcia poglądowe</h1>
        <p className="text-body-lg text-ink-secondary">
          Strona główna pokazuje zdjęcia wydruków 3D z Wikimedia Commons. To nie są zdjęcia naszych
          produktów. Poniżej autorzy i licencje.
        </p>
      </div>
      <ul className="flex max-w-2xl flex-col divide-y divide-hairline border-y border-hairline">
        {photoCredits.map(({ alt, credit }) => (
          <li key={credit.page} className="flex flex-col gap-1 py-4">
            <p className="text-body-lg text-ink">{alt}</p>
            <p className="text-body-sm text-ink-mute">
              {credit.author},{" "}
              <a href={credit.licenceUrl} className={linkClassName} rel="license noreferrer">
                {credit.licence}
              </a>
              ,{" "}
              <a href={credit.page} className={linkClassName} rel="noreferrer">
                Wikimedia Commons
              </a>
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
