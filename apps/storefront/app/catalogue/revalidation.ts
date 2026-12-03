import type { ShouldRevalidateFunctionArgs } from "react-router";

export function skipRevalidationOnListingChanges({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: Pick<
  ShouldRevalidateFunctionArgs,
  "currentUrl" | "nextUrl" | "formMethod" | "defaultShouldRevalidate"
>): boolean {
  const isNavigation = formMethod === undefined || formMethod.toUpperCase() === "GET";
  const onlySearchChanged =
    currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search;

  return isNavigation && onlySearchChanged ? false : defaultShouldRevalidate;
}
