export interface NextPathOptions {
  blocked?: readonly string[];
  fallback?: string;
}

const PROBE_ORIGIN = "http://next.invalid";

function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);

    return code < 0x20 || code === 0x7f || character === "\\";
  });
}

function comparablePath(pathname: string): string {
  let decoded = pathname;

  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    decoded = pathname;
  }

  const lower = decoded.toLowerCase();

  return lower.length > 1 && lower.endsWith("/") ? lower.replace(/\/+$/, "") : lower;
}

function isBlocked(pathname: string, blocked: readonly string[]): boolean {
  const path = comparablePath(pathname);

  return blocked.some((entry) => {
    const target = entry.toLowerCase();

    return path === target || path.startsWith(`${target}/`);
  });
}

export function safeNextPath(
  value: FormDataEntryValue | string | null | undefined,
  { blocked = [], fallback = "/" }: NextPathOptions = {},
): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    hasUnsafeCharacter(value)
  ) {
    return fallback;
  }

  let url: URL;

  try {
    url = new URL(value, PROBE_ORIGIN);
  } catch {
    return fallback;
  }

  if (url.origin !== PROBE_ORIGIN || isBlocked(url.pathname, blocked)) {
    return fallback;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

export function requestedNextPath(form: FormData, url: URL, options: NextPathOptions = {}): string {
  const submitted = form.get("next");

  return safeNextPath(
    typeof submitted === "string" && submitted !== "" ? submitted : url.searchParams.get("next"),
    options,
  );
}

export function loginHref(url: URL, loginPath: string, home = "/"): string {
  const next = `${url.pathname}${url.search}`;

  return next === home ? loginPath : `${loginPath}?${new URLSearchParams({ next })}`;
}
