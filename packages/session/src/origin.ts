function originOf(value: string | null): string | null {
  if (value === null || value === "" || value === "null") {
    return value === "null" ? "null" : null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return "null";
  }
}

export function isSameOrigin(request: Request, url: URL): boolean {
  const origin =
    originOf(request.headers.get("Origin")) ?? originOf(request.headers.get("Referer"));

  if (origin !== null) {
    return origin === url.origin;
  }

  const site = request.headers.get("Sec-Fetch-Site");

  return site === null || site === "same-origin" || site === "none";
}
