import type { LinkProps } from "@multitenant/ui";
import { Link } from "react-router";

export function RouterLink({ href, ...props }: LinkProps) {
  return <Link to={href} {...props} />;
}
