import { Badge, Button, cx } from "@multitenant/ui";
import { Link, useFetcher } from "react-router";

import { CART_PATH, type CartLine, lineProblems, maxQuantity } from "~/cart/cart";
import type { CartActionResult } from "~/cart/cart-actions.server";
import { productHref, sortedImages } from "~/catalogue/product";
import { Price } from "~/components/price";

function pendingQuantity(formData: FormData | undefined, fallback: number): number {
  const value = formData?.get("quantity");

  return typeof value === "string" && formData?.get("intent") === "update"
    ? Number(value)
    : fallback;
}

export function CartLineItem({ line }: { line: CartLine }) {
  const fetcher = useFetcher<CartActionResult>();
  const busy = fetcher.state !== "idle";
  const removing = busy && fetcher.formData?.get("intent") === "remove";
  const quantity = pendingQuantity(fetcher.formData, line.quantity);
  const max = line.product === null ? line.quantity : maxQuantity(line.product);
  const [image] = sortedImages(line.product?.images);
  const problem = line.problem === null ? null : lineProblems[line.problem];
  const failure = fetcher.data?.ok === false ? fetcher.data.message : null;

  return (
    <li
      aria-busy={busy}
      className={cx(
        "flex gap-4 py-5 transition-opacity sm:gap-6",
        removing && "opacity-50",
        problem !== null && "rounded-lg bg-warning-soft/40 px-3 sm:px-4",
      )}
    >
      <div className="size-20 shrink-0 overflow-hidden rounded-md border border-hairline bg-canvas-soft sm:size-24">
        {image !== undefined && (
          <img src={image.url} alt={image.alt ?? ""} className="size-full object-cover" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="flex min-w-0 flex-col gap-1">
            {line.product === null ? (
              <span className="text-body-lg text-ink">{line.name}</span>
            ) : (
              <Link
                to={productHref(line.product)}
                className="text-body-lg text-ink underline-offset-4 hover:text-accent-text hover:underline"
              >
                {line.name}
              </Link>
            )}
            {line.unit_price !== null && (
              <span className="text-caption text-ink-mute">
                <Price money={line.unit_price} /> / szt.
              </span>
            )}
          </div>
          {line.total === null ? (
            <span className="text-body text-ink-mute">—</span>
          ) : (
            <Price
              money={line.total}
              className={cx(
                "text-body-lg font-medium",
                problem === null ? "text-ink" : "text-ink-mute line-through",
              )}
            />
          )}
        </div>
        {problem !== null && (
          <div className="flex flex-col gap-1">
            <Badge tone="warning" className="self-start">
              {problem.label}
            </Badge>
            <p className="text-body-sm text-ink-secondary">
              {problem.description}
              {line.problem === "insufficient_stock" && max > 0 && ` Dostępne: ${max} szt.`}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {line.product !== null && line.problem !== "unavailable" && max > 0 && (
            <fetcher.Form method="post" action={CART_PATH} className="flex items-center gap-1">
              <input type="hidden" name="intent" value="update" />
              <input type="hidden" name="product_id" value={line.product_id} />
              <Button
                type="submit"
                name="quantity"
                value={Math.min(quantity - 1, max)}
                variant="ghost"
                size="sm"
                disabled={busy || quantity <= 1}
                aria-label={`Zmniejsz ilość: ${line.name}`}
                className="w-8 px-0"
              >
                −
              </Button>
              <output
                aria-live="polite"
                aria-label={`Ilość: ${line.name}`}
                className="min-w-8 text-center text-body tabular-nums"
              >
                {quantity}
              </output>
              <Button
                type="submit"
                name="quantity"
                value={quantity + 1}
                variant="ghost"
                size="sm"
                disabled={busy || quantity >= max}
                aria-label={`Zwiększ ilość: ${line.name}`}
                className="w-8 px-0"
              >
                +
              </Button>
              {line.problem === "insufficient_stock" && (
                <Button type="submit" name="quantity" value={max} size="sm" disabled={busy}>
                  Ustaw {max} szt.
                </Button>
              )}
            </fetcher.Form>
          )}
          {(line.product === null || line.problem === "unavailable" || max === 0) && (
            <span className="text-body-sm text-ink-mute">Ilość: {line.quantity}</span>
          )}
          <fetcher.Form method="post" action={CART_PATH} className="ml-auto">
            <input type="hidden" name="intent" value="remove" />
            <input type="hidden" name="product_id" value={line.product_id} />
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              disabled={busy}
              aria-label={`Usuń z koszyka: ${line.name}`}
            >
              Usuń
            </Button>
          </fetcher.Form>
        </div>
        {failure !== null && (
          <p role="alert" className="text-body-sm text-danger">
            {failure}
          </p>
        )}
      </div>
    </li>
  );
}
