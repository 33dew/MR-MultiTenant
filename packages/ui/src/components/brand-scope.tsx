import type { ComponentProps } from "react";

import { type StoreTheme, storeThemeAttributes } from "../store-theme";

export interface BrandScopeProps extends ComponentProps<"div"> {
  theme: StoreTheme | null | undefined;
}

export function BrandScope({ theme, style, ...props }: BrandScopeProps) {
  const attributes = storeThemeAttributes(theme);

  return <div {...props} {...attributes} style={{ ...attributes.style, ...style }} />;
}
