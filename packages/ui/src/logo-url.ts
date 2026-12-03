const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const PROBE_ORIGIN = "https://logo.invalid";

function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);

    return code <= 0x20 || code === 0x7f || character === "\\";
  });
}

export function isSafeLogoUrl(value: unknown): value is string {
  if (typeof value !== "string" || value === "" || hasUnsafeCharacter(value)) {
    return false;
  }

  try {
    if (value.startsWith("/")) {
      return !value.startsWith("//") && new URL(value, PROBE_ORIGIN).origin === PROBE_ORIGIN;
    }

    return ALLOWED_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    return false;
  }
}
