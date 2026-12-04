export const colorTokens = [
  { name: "bg", className: "bg-bg" },
  { name: "surface", className: "bg-surface" },
  { name: "sunk", className: "bg-sunk" },
  { name: "ink", className: "bg-ink" },
  { name: "ink-2", className: "bg-ink-2" },
  { name: "ink-3", className: "bg-ink-3" },
  { name: "line", className: "bg-line" },
  { name: "line-strong", className: "bg-line-strong" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-hover", className: "bg-accent-hover" },
  { name: "accent-soft", className: "bg-accent-soft" },
  { name: "accent-text", className: "bg-accent-text" },
  { name: "ok", className: "bg-ok" },
  { name: "warn", className: "bg-warn" },
  { name: "err", className: "bg-err" },
  { name: "info", className: "bg-info" },
] as const;

export const typeTokens = [
  { name: "d2", className: "heading text-d2", sample: "Drukujemy na zamówienie" },
  { name: "h1", className: "heading text-h1", sample: "Nowości w katalogu" },
  { name: "h2", className: "heading text-h2", sample: "Uchwyt na telefon" },
  { name: "h3", className: "heading text-h3", sample: "Zamówienia z ostatnich 7 dni" },
  { name: "h4", className: "heading text-h4", sample: "Dane do wysyłki" },
  {
    name: "lg",
    className: "text-lg",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  {
    name: "base",
    className: "text-base",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  {
    name: "sm",
    className: "text-sm",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  { name: "xs", className: "text-xs", sample: "Ostatnia zmiana 12 min temu" },
  { name: "eyebrow", className: "eyebrow", sample: "Nowość" },
] as const;

export const radiusTokens = [
  { name: "xs", className: "rounded-xs" },
  { name: "sm", className: "rounded-sm" },
  { name: "md", className: "rounded-md" },
  { name: "lg", className: "rounded-lg" },
  { name: "full", className: "rounded-full" },
] as const;

export const spacingTokens = [0.5, 1, 2, 3, 4, 6, 8, 16] as const;
