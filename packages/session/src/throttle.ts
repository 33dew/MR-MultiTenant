function waitLabel(seconds: number): string {
  return seconds < 60 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`;
}

export function tooManyAttemptsMessage(retryAfter: number | null): string {
  return retryAfter === null || retryAfter <= 0
    ? "Zbyt wiele prób. Spróbuj ponownie za chwilę."
    : `Zbyt wiele prób. Spróbuj ponownie za ${waitLabel(retryAfter)}.`;
}
