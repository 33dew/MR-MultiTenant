import { cx } from "../cx";
import { isSafeLogoUrl } from "../logo-url";

export interface StoreLogoProps {
  name: string;
  logoUrl?: string | null;
  className?: string;
}

export function StoreLogo({ name, logoUrl, className }: StoreLogoProps) {
  if (isSafeLogoUrl(logoUrl)) {
    return <img src={logoUrl} alt={name} className={cx("h-8 w-auto", className)} />;
  }

  return (
    <span className={cx("inline-flex items-center gap-2 text-heading-sm text-ink", className)}>
      <span aria-hidden="true" className="size-3 rounded-xs bg-accent" />
      {name}
    </span>
  );
}
