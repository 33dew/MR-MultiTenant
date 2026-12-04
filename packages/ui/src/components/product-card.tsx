import type { ReactNode } from "react";

import { cx } from "../cx";
import { UiLink } from "./link";
import { type ImageTint, ProductImage } from "./product-image";

export interface ProductCardProps {
  href: string;
  name: string;
  price: ReactNode;
  availability?: ReactNode;
  image?: { src: string; alt?: string | null } | null;
  tint?: ImageTint;
  unavailable?: boolean;
  className?: string;
}

export function ProductCard({
  href,
  name,
  price,
  availability,
  image,
  tint,
  unavailable = false,
  className,
}: ProductCardProps) {
  return (
    <UiLink
      href={href}
      className={cx(
        "group flex min-w-0 flex-col gap-2.5 text-inherit no-underline",
        unavailable && "text-ink-2",
        className,
      )}
    >
      <ProductImage
        src={image?.src}
        alt={image?.alt ?? ""}
        tint={tint}
        className={cx(
          "aspect-4/5 preset-auto:aspect-square preset-zabawki:aspect-square preset-zabawki:rounded-md preset-zabawki:border-2 preset-zabawki:border-ink",
          unavailable && "opacity-70",
        )}
        imageClassName="transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <span className="text-[0.9375rem] leading-[1.3] font-semibold group-hover:underline group-hover:underline-offset-3 preset-zabawki:text-base">
        {name}
      </span>
      <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <span className="price">{price}</span>
        {availability}
      </span>
    </UiLink>
  );
}

export function ProductGrid({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ul
      className={cx(
        "m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-x-6 sm:gap-y-10",
        className,
      )}
    >
      {children}
    </ul>
  );
}
