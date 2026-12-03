export function isSafeLogoUrl(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return true;
  }

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
