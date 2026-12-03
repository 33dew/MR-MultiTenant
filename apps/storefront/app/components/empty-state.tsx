import { Card, CardDescription, CardTitle } from "@multitenant/ui";
import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <Card tone="soft" padding="lg" className="flex flex-col items-start gap-4">
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="mt-2 text-body">{children}</CardDescription>
      </div>
      {action}
    </Card>
  );
}
