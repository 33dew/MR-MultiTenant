import { Link } from "react-router";

export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="self-start text-body-sm text-ink-mute underline-offset-4 hover:text-ink hover:underline"
    >
      <span aria-hidden="true">← </span>
      {children}
    </Link>
  );
}
