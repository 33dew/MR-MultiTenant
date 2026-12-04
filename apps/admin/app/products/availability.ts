import type { Schemas } from "@multitenant/api-client";
import type { AvailabilityStatus } from "@multitenant/ui";

type Availability = Schemas["ProductAvailability"];

export const LOW_STOCK = 2;

export function availabilityStatus(
  availability: Availability,
  stock: number | null,
): AvailabilityStatus {
  switch (availability) {
    case "made_to_order":
      return "order";
    case "out_of_stock":
      return "out";
    case "in_stock":
      return (stock ?? 0) <= LOW_STOCK ? "low" : "in";
  }
}

export function availabilityLabel(availability: Availability, stock: number | null): string {
  switch (availability) {
    case "made_to_order":
      return "Na zamówienie";
    case "out_of_stock":
      return "Brak w magazynie";
    case "in_stock":
      return `${stock ?? 0} szt.`;
  }
}
