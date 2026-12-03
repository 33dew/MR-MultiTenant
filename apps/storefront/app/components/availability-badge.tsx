import { Badge } from "@multitenant/ui";

import { availability, type ProductAvailability } from "~/catalogue/product";

export function AvailabilityBadge({ value }: { value: ProductAvailability }) {
  const { label, tone } = availability[value];

  return <Badge tone={tone}>{label}</Badge>;
}
