import { Badge, Card } from "@multitenant/ui";
import type { ReactNode } from "react";

import { addressLines, type SavedAddress } from "~/checkout/address";

export function AddressCard({ address, actions }: { address: SavedAddress; actions: ReactNode }) {
  return (
    <Card padding="md" className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <address className="flex flex-col text-body-sm text-ink-secondary not-italic">
          {addressLines(address).map((line, index) => (
            <span key={line} className={index === 0 ? "font-medium text-ink" : undefined}>
              {line}
            </span>
          ))}
        </address>
        {address.is_default && <Badge tone="accent">Domyślny</Badge>}
      </div>
      <div className="mt-auto flex flex-wrap gap-2">{actions}</div>
    </Card>
  );
}
