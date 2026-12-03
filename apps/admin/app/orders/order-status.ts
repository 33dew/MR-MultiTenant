import type { OrderStatus } from "@multitenant/ui";

const transitionLabels: Record<OrderStatus, string> = {
  pending: "Przywróć do oczekujących",
  paid: "Oznacz jako opłacone",
  processing: "Rozpocznij realizację",
  shipped: "Oznacz jako wysłane",
  completed: "Oznacz jako zrealizowane",
  cancelled: "Anuluj zamówienie",
};

export function transitionLabel(status: OrderStatus): string {
  return transitionLabels[status];
}

export function needsConfirmation(status: OrderStatus): boolean {
  return status === "cancelled";
}

export function parseTransition(
  value: FormDataEntryValue | null,
  allowed: readonly OrderStatus[],
): OrderStatus | null {
  return allowed.find((status) => status === value) ?? null;
}
