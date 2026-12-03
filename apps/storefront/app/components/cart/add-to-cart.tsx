import { Button, cx, Input } from "@multitenant/ui";
import { useId } from "react";
import { Link, useFetcher } from "react-router";

import { CART_PATH, maxQuantity } from "~/cart/cart";
import type { CartActionResult } from "~/cart/cart-actions.server";
import type { ProductSummary } from "~/catalogue/product";

export interface AddToCartProps {
  product: Pick<ProductSummary, "id" | "name" | "availability" | "stock_quantity">;
  compact?: boolean;
  className?: string;
}

export function AddToCart({ product, compact = false, className }: AddToCartProps) {
  const fetcher = useFetcher<CartActionResult>();
  const quantityId = useId();
  const statusId = useId();
  const max = maxQuantity(product);
  const busy = fetcher.state !== "idle";
  const result = busy ? undefined : fetcher.data;

  if (max === 0) {
    return (
      <div className={cx("flex flex-col gap-2", className)}>
        <Button disabled size={compact ? "sm" : "md"} className={compact ? "" : "sm:self-start"}>
          Niedostępny
        </Button>
        {!compact && (
          <p className="text-caption text-ink-mute">Produkt jest chwilowo niedostępny.</p>
        )}
      </div>
    );
  }

  return (
    <fetcher.Form
      method="post"
      action={CART_PATH}
      className={cx("flex flex-col gap-2", className)}
      aria-describedby={statusId}
    >
      <input type="hidden" name="intent" value="add" />
      <input type="hidden" name="product_id" value={product.id} />
      <div className={cx("flex items-end gap-3", compact && "gap-2")}>
        {compact ? (
          <input type="hidden" name="quantity" value="1" />
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={quantityId} className="text-body-sm font-medium text-ink">
              Ilość
            </label>
            <Input
              id={quantityId}
              name="quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              defaultValue={1}
              required
              className="w-20 tabular-nums"
            />
          </div>
        )}
        <Button
          type="submit"
          size={compact ? "sm" : "md"}
          disabled={busy}
          aria-label={compact && !busy ? `Do koszyka: ${product.name}` : undefined}
          className={compact ? "w-full" : "flex-1 sm:flex-none"}
        >
          {busy ? "Dodawanie…" : compact ? "Do koszyka" : "Dodaj do koszyka"}
        </Button>
      </div>
      <p
        id={statusId}
        role="status"
        className={cx("text-caption", result?.ok === false ? "text-danger" : "text-ink-mute")}
      >
        {result?.ok === true && (
          <>
            Dodano do koszyka.{" "}
            <Link to={CART_PATH} className="text-accent-text underline-offset-4 hover:underline">
              Zobacz koszyk
            </Link>
          </>
        )}
        {result?.ok === false && result.message}
        {result === undefined && !compact && product.stock_quantity !== null && (
          <>W magazynie: {product.stock_quantity} szt.</>
        )}
      </p>
    </fetcher.Form>
  );
}
