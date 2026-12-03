export const colorTokens = [
  { name: "canvas", className: "bg-canvas" },
  { name: "canvas-soft", className: "bg-canvas-soft" },
  { name: "canvas-warm", className: "bg-canvas-warm" },
  { name: "surface", className: "bg-surface" },
  { name: "surface-raised", className: "bg-surface-raised" },
  { name: "surface-inverse", className: "bg-surface-inverse" },
  { name: "ink", className: "bg-ink" },
  { name: "ink-secondary", className: "bg-ink-secondary" },
  { name: "ink-mute", className: "bg-ink-mute" },
  { name: "ink-inverse-mute", className: "bg-ink-inverse-mute" },
  { name: "hairline", className: "bg-hairline" },
  { name: "hairline-strong", className: "bg-hairline-strong" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-hover", className: "bg-accent-hover" },
  { name: "accent-press", className: "bg-accent-press" },
  { name: "accent-soft", className: "bg-accent-soft" },
  { name: "accent-text", className: "bg-accent-text" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "danger", className: "bg-danger" },
  { name: "info", className: "bg-info" },
] as const;

export const typeTokens = [
  { name: "display-2xl", className: "text-display-2xl", sample: "Drukujemy na zamówienie" },
  { name: "display-xl", className: "text-display-xl", sample: "Drukujemy na zamówienie" },
  { name: "display-lg", className: "text-display-lg", sample: "Nowości w katalogu" },
  { name: "display-md", className: "text-display-md", sample: "Uchwyt na telefon" },
  { name: "heading-lg", className: "text-heading-lg", sample: "Zamówienia z ostatnich 7 dni" },
  { name: "heading-md", className: "text-heading-md", sample: "Dane do wysyłki" },
  { name: "heading-sm", className: "text-heading-sm", sample: "Materiał i kolor" },
  {
    name: "body-lg",
    className: "text-body-lg",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  {
    name: "body",
    className: "text-body",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  {
    name: "body-sm",
    className: "text-body-sm",
    sample: "PETG, warstwa 0,2 mm, wypełnienie 20%. Wysyłka w 3 dni robocze.",
  },
  { name: "caption", className: "text-caption", sample: "Ostatnia zmiana 12 min temu" },
  { name: "micro", className: "text-micro uppercase", sample: "Nowość" },
] as const;

export const radiusTokens = [
  { name: "xs · 4px", className: "rounded-xs" },
  { name: "sm · 6px", className: "rounded-sm" },
  { name: "md · 8px", className: "rounded-md" },
  { name: "lg · 12px", className: "rounded-lg" },
  { name: "xl · 16px", className: "rounded-xl" },
  { name: "full", className: "rounded-full" },
] as const;

export const shadowTokens = [
  { name: "flat", className: "border border-hairline" },
  { name: "raised", className: "shadow-raised" },
  { name: "floating", className: "shadow-floating" },
] as const;

export const spacingTokens = [0.5, 1, 2, 3, 4, 6, 8, 16] as const;
