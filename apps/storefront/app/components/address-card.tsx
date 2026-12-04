import { Badge } from "@multitenant/ui";
import type { ReactNode } from "react";

import { addressLines, type SavedAddress } from "~/checkout/address";

export function AddressCard({ address, actions }: { address: SavedAddress; actions: ReactNode }) {
  const [name, ...lines] = addressLines(address);

  return (
    <div className="flex h-full flex-col gap-2 border-r border-b border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <strong className="font-semibold">{name}</strong>
        {address.is_default && (
          <Badge tone="neutral" mark="none">
            Domyślny
          </Badge>
        )}
      </div>
      <address className="flex flex-col text-sm text-ink-2 not-italic">
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </address>
      <div className="mt-auto flex flex-wrap gap-2 pt-1.5">{actions}</div>
    </div>
  );
}
