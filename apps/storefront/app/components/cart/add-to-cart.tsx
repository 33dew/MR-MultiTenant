import {
  BagIcon,
  Button,
  cx,
  ErrorIcon,
  QuantityButton,
  QuantityInput,
  QuantityStepper,
} from "@multitenant/ui";
import { useId, useState } from "react";
import { Link, useFetcher } from "react-router";

import { CART_PATH, maxQuantity } from "~/cart/cart";
import type { CartActionResult } from "~/cart/cart-actions.server";
import type { ProductSummary } from "~/catalogue/product";

export interface AddToCartProps {
  product: Pick<ProductSummary, "id" | "name" | "availability" | "stock_quantity">;
  className?: string;
  formClassName?: string;
}

function clamp(value: number, max: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(Math.trunc(value), 1), max) : 1;
}

export function AddToCart({ product, className, formClassName }: AddToCartProps) {
  const fetcher = useFetcher<CartActionResult>();
  const quantityId = useId();
  const statusId = useId();
  const max = maxQuantity(product);
  const [value, setValue] = useState("1");
  const quantity = clamp(Number(value), max);
  const busy = fetcher.state !== "idle";
  const result = busy ? undefined : fetcher.data;

  if (max === 0) {
    return (
      <div className={cx("flex flex-col gap-2", className)}>
        <Button disabled size="lg" className="w-full">
          Niedostępny
        </Button>
        <p className="text-sm text-ink-2">
          Produkt jest chwilowo niedostępny i nie da się go dodać do koszyka.
        </p>
      </div>
    );
  }

  return (
    <fetcher.Form
      method="post"
      action={CART_PATH}
      className={cx("flex flex-col gap-3", className)}
      aria-describedby={statusId}
    >
      <input type="hidden" name="intent" value="add" />
      <input type="hidden" name="product_id" value={product.id} />
      <div className={cx("flex flex-wrap items-end gap-3", formClassName)}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={quantityId} className="text-sm font-semibold text-ink max-md:sr-only">
            Ilość
          </label>
          <QuantityStepper size="lg">
            <QuantityButton
              direction="decrease"
              aria-label="Zmniejsz ilość"
              aria-controls={quantityId}
              disabled={quantity <= 1}
              onClick={() => setValue(String(clamp(quantity - 1, max)))}
            />
            <QuantityInput
              id={quantityId}
              name="quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              required
              value={value}
              onChange={(event) => setValue(event.currentTarget.value)}
              onBlur={() => setValue(String(quantity))}
            />
            <QuantityButton
              direction="increase"
              aria-label="Zwiększ ilość"
              aria-controls={quantityId}
              disabled={quantity >= max}
              onClick={() => setValue(String(clamp(quantity + 1, max)))}
            />
          </QuantityStepper>
        </div>
        <Button type="submit" size="lg" disabled={busy} className="min-w-0 flex-[1_1_13rem]">
          <BagIcon />
          {busy ? "Dodawanie…" : "Dodaj do koszyka"}
        </Button>
      </div>
      <p
        id={statusId}
        role="status"
        className={cx(
          "flex items-start gap-1.5 text-sm empty:hidden",
          result?.ok === false ? "font-semibold text-err" : "text-ink-2",
        )}
      >
        {result?.ok === true && (
          <>
            Dodano do koszyka.{" "}
            <Link to={CART_PATH} className="link text-ink">
              Zobacz koszyk
            </Link>
          </>
        )}
        {result?.ok === false && (
          <>
            <ErrorIcon size={16} className="mt-0.5 shrink-0" />
            <span>Nie udało się dodać do koszyka. {result.message}</span>
          </>
        )}
      </p>
    </fetcher.Form>
  );
}
