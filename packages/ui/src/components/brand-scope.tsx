import type { ComponentProps } from "react";

import { type StoreTheme, storeThemeStyle } from "../store-theme";

export interface BrandScopeProps extends ComponentProps<"div"> {
  theme: StoreTheme | null | undefined;
}

export function BrandScope({ theme, style, ...props }: BrandScopeProps) {
  return <div data-brand="" style={{ ...storeThemeStyle(theme), ...style }} {...props} />;
}
