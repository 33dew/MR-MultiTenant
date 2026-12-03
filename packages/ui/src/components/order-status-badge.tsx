import { type OrderStatus, orderStatusLabel, orderStatusTone } from "../order-status";
import { Badge, type BadgeProps } from "./badge";

export interface OrderStatusBadgeProps extends Omit<BadgeProps, "tone" | "children"> {
  status: OrderStatus;
}

export function OrderStatusBadge({ status, ...props }: OrderStatusBadgeProps) {
  return (
    <Badge tone={orderStatusTone(status)} {...props}>
      {orderStatusLabel(status)}
    </Badge>
  );
}
