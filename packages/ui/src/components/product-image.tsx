import type { CSSProperties, ReactNode } from "react";

import { cx } from "../cx";

export type ImageTint = 1 | 2 | 3 | 4;

export interface ProductImageProps {
  src?: string | null;
  alt?: string;
  caption?: ReactNode;
  tint?: ImageTint;
  loading?: "lazy" | "eager";
  sizes?: string;
  className?: string;
  imageClassName?: string;
}

const tints: Record<ImageTint, string> = {
  1: "var(--tint-1)",
  2: "var(--tint-2)",
  3: "var(--tint-3)",
  4: "var(--tint-4)",
};

export function ProductImage({
  src,
  alt = "",
  caption,
  tint,
  loading = "lazy",
  sizes,
  className,
  imageClassName,
}: ProductImageProps) {
  const style = tint === undefined ? undefined : ({ "--ph": tints[tint] } as CSSProperties);

  return (
    <div
      style={style}
      className={cx(
        "relative flex w-full items-end overflow-hidden rounded-xs bg-(--ph,var(--placeholder))",
        className,
      )}
    >
      {src === undefined || src === null ? (
        <>
          <span aria-hidden="true" className="layers absolute inset-0" />
          {caption !== undefined && (
            <span className="relative px-3 py-2.5 font-mono text-[0.6875rem] leading-[1.35] text-ink-2">
              {caption}
            </span>
          )}
        </>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          sizes={sizes}
          className={cx("absolute inset-0 size-full object-cover", imageClassName)}
        />
      )}
    </div>
  );
}
