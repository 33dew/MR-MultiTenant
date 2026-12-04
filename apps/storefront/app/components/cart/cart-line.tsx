import {
  Button,
  cx,
  FieldError,
  ProductImage,
  QuantityButton,
  QuantityStepper,
  quantityValueClassName,
  StockAvailability,
  TrashIcon,
} from "@multitenant/ui";
import { Link, useFetcher } from "react-router";

import { CART_PATH, type CartLine, lineProblems, maxQuantity } from "~/cart/cart";
import type { CartActionResult } from "~/cart/cart-actions.server";
import { productHref, sortedImages } from "~/catalogue/product";
import { Price } from "~/components/price";
import { productStock } from "~/components/product-card";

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
  const unavailable = line.product === null || line.problem === "unavailable" || max === 0;
  const shortage = line.problem === "insufficient_stock" && !unavailable;
  const failure = fetcher.data?.ok === false ? fetcher.data.message : null;
  const errorId = `cart-line-${line.product_id}-error`;

  return (
    <li
      aria-busy={busy}
      className={cx(
        "flex gap-4 border-t border-line py-5 transition-opacity md:items-start",
        removing && "opacity-50",
        shortage && "bg-[color-mix(in_oklch,var(--warn)_6%,transparent)] px-3",
        unavailable && "bg-sunk px-3",
      )}
    >
      <ProductImage
        src={image?.url}
        alt={image?.alt ?? ""}
        className={cx("size-18! shrink-0 md:size-24!", unavailable && "opacity-50")}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-start md:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-3">
            {line.product === null || unavailable ? (
              <span className="font-semibold text-ink-2 line-through">{line.name}</span>
            ) : (
              <Link
                to={productHref(line.product)}
                className="font-semibold text-ink no-underline hover:underline hover:underline-offset-3"
              >
                {line.name}
              </Link>
            )}
            <span className="md:hidden">
              <LineTotal line={line} unavailable={unavailable} />
            </span>
          </div>
          <span className="mono text-xs text-ink-3">
            {line.product?.sku}
            {line.product !== null && line.unit_price !== null && " · "}
            {line.unit_price !== null && (
              <>
                <Price money={line.unit_price} /> / szt.
              </>
            )}
          </span>
          {unavailable ? (
            <span className="text-[0.8125rem] font-semibold text-ink-2">
              {lineProblems.unavailable.label} — nie wliczamy do sumy
            </span>
          ) : (
            line.product !== null && <StockAvailability stock={productStock(line.product)} />
          )}
          {failure !== null && (
            <p role="alert" className="text-sm font-semibold text-err">
              {failure}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 md:w-44 md:flex-col md:items-start">
          {unavailable ? (
            <span className="text-sm text-ink-3">Ilość: {line.quantity}</span>
          ) : (
            <fetcher.Form method="post" action={CART_PATH} className="flex flex-col gap-2">
              <input type="hidden" name="intent" value="update" />
              <input type="hidden" name="product_id" value={line.product_id} />
              <QuantityStepper invalid={shortage} className="h-10 md:h-11">
                <QuantityButton
                  type="submit"
                  name="quantity"
                  value={Math.min(quantity - 1, max)}
                  direction="decrease"
                  disabled={busy || quantity <= 1}
                  aria-label={`Zmniejsz ilość: ${line.name}`}
                />
                <output
                  aria-live="polite"
                  aria-label={`Ilość: ${line.name}`}
                  aria-describedby={shortage ? errorId : undefined}
                  className={quantityValueClassName("flex items-center justify-center")}
                >
                  {quantity}
                </output>
                <QuantityButton
                  type="submit"
                  name="quantity"
                  value={quantity + 1}
                  direction="increase"
                  disabled={busy || quantity >= max}
                  aria-label={`Zwiększ ilość: ${line.name}`}
                />
              </QuantityStepper>
              {shortage && (
                <>
                  <FieldError id={errorId}>Dostępne tylko {max} szt.</FieldError>
                  <Button
                    type="submit"
                    name="quantity"
                    value={max}
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    className="self-start"
                  >
                    Zmień na {max}
                  </Button>
                </>
              )}
            </fetcher.Form>
          )}
        </div>
        <span className="hidden w-32 pt-2.5 text-right md:block">
          <LineTotal line={line} unavailable={unavailable} />
        </span>
      </div>
      <fetcher.Form method="post" action={CART_PATH} className="self-start md:pt-0.5">
        <input type="hidden" name="intent" value="remove" />
        <input type="hidden" name="product_id" value={line.product_id} />
        {unavailable ? (
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={busy}
            aria-label={`Usuń z koszyka: ${line.name}`}
          >
            Usuń
          </Button>
        ) : (
          <Button
            type="submit"
            variant="ghost"
            icon
            disabled={busy}
            aria-label={`Usuń z koszyka: ${line.name}`}
          >
            <TrashIcon />
          </Button>
        )}
      </fetcher.Form>
    </li>
  );
}

function LineTotal({ line, unavailable }: { line: CartLine; unavailable: boolean }) {
  if (unavailable || line.total === null) {
    return <span className="text-sm text-ink-3">—</span>;
  }

  return (
    <Price
      money={line.total}
      className={cx("price", line.problem !== null && "text-ink-3 line-through")}
    />
  );
}
