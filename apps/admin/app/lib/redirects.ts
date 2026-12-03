function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);

    return code < 0x20 || code === 0x7f || character === "\\";
  });
}

export function safeNextPath(value: FormDataEntryValue | string | null | undefined): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    hasUnsafeCharacter(value) ||
    value.startsWith("/login") ||
    value.startsWith("/logout")
  ) {
    return "/";
  }

  return value;
}

export function loginHref(url: URL): string {
  const next = `${url.pathname}${url.search}`;

  return next === "/" ? "/login" : `/login?${new URLSearchParams({ next })}`;
}
