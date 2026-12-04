import {
  type OrderStatus,
  orderStatusLabel,
  orderStatusMark,
  orderStatusTone,
} from "../order-status";
import { Badge, type BadgeProps } from "./badge";

export interface OrderStatusBadgeProps extends Omit<BadgeProps, "tone" | "mark" | "children"> {
  status: OrderStatus;
}

export function OrderStatusBadge({ status, ...props }: OrderStatusBadgeProps) {
  return (
    <Badge tone={orderStatusTone(status)} mark={orderStatusMark(status)} {...props}>
      {status === "cancelled" && <span aria-hidden="true">✕</span>}
      {orderStatusLabel(status)}
    </Badge>
  );
}
