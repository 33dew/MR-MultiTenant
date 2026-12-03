import type { Schemas } from "@multitenant/api-client";

type Availability = Schemas["ProductAvailability"];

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
