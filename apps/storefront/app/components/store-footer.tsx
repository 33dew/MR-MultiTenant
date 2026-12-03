import { Link } from "react-router";

import { PHOTO_CREDITS_PATH } from "~/home/photos";
import type { Storefront } from "~/store/storefront";

export function StoreFooter({
  store,
  photoCredits = false,
}: {
  store: Storefront;
  photoCredits?: boolean;
}) {
  return (
    <footer className="border-t border-hairline bg-canvas-soft">
      <div className="mx-auto flex max-w-content flex-col gap-2 px-4 py-10 text-body-sm text-ink-mute sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-8 sm:px-6">
        <p>
          © <span className="text-ink">{store.name}</span>
        </p>
        {photoCredits && (
          <p>
            <Link
              to={PHOTO_CREDITS_PATH}
              className="underline-offset-4 hover:text-ink hover:underline focus-visible:underline"
            >
              Zdjęcia poglądowe z Wikimedia Commons
            </Link>
          </p>
        )}
        <p>Ceny podane w {store.currency}</p>
      </div>
    </footer>
  );
}
