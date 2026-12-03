export interface Flash {
  tone: "success" | "danger";
  message: string;
}

export function parseFlash(value: unknown): Flash | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const tone: unknown = Reflect.get(value, "tone");
  const message: unknown = Reflect.get(value, "message");

  return (tone === "success" || tone === "danger") && typeof message === "string" && message !== ""
    ? { tone, message }
    : null;
}
