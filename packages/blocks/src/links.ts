const unsafeCharacters = /[\s\\\u0000-\u001f\u007f]/;

export function isSafeHref(value: unknown): value is string {
  if (typeof value !== "string" || value === "" || unsafeCharacters.test(value)) {
    return false;
  }

  if (value.startsWith("#")) {
    return value.length > 1;
  }

  return value.startsWith("/") && !value.startsWith("//");
}

export function safeHref(value: unknown): string {
  return isSafeHref(value) ? value : "";
}

export function isHrefField(key: string): boolean {
  return key === "href" || key.endsWith("Href");
}
