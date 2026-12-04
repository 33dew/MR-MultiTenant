import { cx } from "../cx";
import { isSafeLogoUrl } from "../logo-url";
import type { StorePreset } from "../store-preset";
import { wordmarkParts } from "../wordmark";

export interface StoreLogoProps {
  name: string;
  preset?: StorePreset;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  mark?: boolean;
  className?: string;
}

const sizes: Record<StorePreset, Record<NonNullable<StoreLogoProps["size"]>, string>> = {
  druk: { sm: "text-[1.25rem]", md: "text-[1.625rem]", lg: "text-[2.5rem]" },
  auto: { sm: "text-[0.875rem]", md: "text-lg", lg: "text-h3" },
  zabawki: { sm: "text-lg", md: "text-[1.875rem]", lg: "text-h2" },
};

function Mark({
  preset,
  size,
}: {
  preset: StorePreset;
  size: NonNullable<StoreLogoProps["size"]>;
}) {
  const scale = size === "sm" ? 0.75 : 1;

  if (preset === "auto") {
    return (
      <svg width={34 * scale} height={22 * scale} viewBox="0 0 34 22" aria-hidden="true">
        <rect x="1" y="1" width="32" height="20" className="fill-none stroke-ink stroke-2" />
        <rect x="6" y="6" width="10" height="10" className="fill-accent" />
        <path d="M20 8h8M20 14h5" className="stroke-ink stroke-2" />
      </svg>
    );
  }

  if (preset === "druk") {
    return (
      <svg width={30 * scale} height={30 * scale} viewBox="0 0 30 30" aria-hidden="true">
        <rect x="9" y="3" width="12" height="6" className="fill-accent" />
        <rect x="5" y="11" width="20" height="6" className="fill-accent" />
        <rect x="1" y="19" width="28" height="6" className="fill-ink" />
      </svg>
    );
  }

  return null;
}

export function StoreLogo({
  name,
  preset = "druk",
  logoUrl,
  size = "md",
  mark = true,
  className,
}: StoreLogoProps) {
  if (isSafeLogoUrl(logoUrl)) {
    return <img src={logoUrl} alt={name} className={cx("h-8 w-auto", className)} />;
  }

  const [head, separator, tail] = wordmarkParts(name, preset);

  if (preset === "zabawki") {
    return (
      <span
        className={cx(
          "inline-flex items-center rounded-md border-2 border-ink bg-accent px-4 pt-1.5 pb-2.5 text-on-accent",
          className,
        )}
      >
        <span className={cx("heading leading-none", sizes.zabawki[size])}>{head}</span>
      </span>
    );
  }

  return (
    <span
      className={cx(
        "inline-flex items-center gap-2.5 text-ink",
        preset === "auto" && "gap-3",
        className,
      )}
    >
      {mark && <Mark preset={preset} size={size} />}
      <span
        className={cx(
          "heading leading-none whitespace-nowrap",
          preset === "auto" && "tracking-[0.06em]",
          sizes[preset][size],
        )}
      >
        {head}
        {separator !== "" && <span className="text-accent-text">{separator}</span>}
        {tail !== "" && (
          <span className={preset === "druk" ? "text-accent-text" : undefined}>{tail}</span>
        )}
      </span>
    </span>
  );
}
