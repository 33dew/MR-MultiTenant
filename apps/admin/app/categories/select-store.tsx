import { Button, Card, CardDescription, CardTitle } from "@multitenant/ui";
import { Form } from "react-router";

import type { AdminStore } from "~/lib/admin-data";

export interface SelectStoreProps {
  stores: readonly Pick<AdminStore, "id" | "name">[];
  redirectTo: string;
}

export function SelectStore({ stores, redirectTo }: SelectStoreProps) {
  return (
    <Card tone="soft" padding="lg" className="flex flex-col gap-5">
      <div>
        <CardTitle>Wybierz sklep</CardTitle>
        <CardDescription className="mt-2 text-body">
          Kategorie są osobne dla każdego sklepu. Wybierz sklep tutaj albo w górnym pasku.
        </CardDescription>
      </div>
      <Form method="post" action="/store-scope" className="flex flex-wrap gap-2">
        <input type="hidden" name="redirect_to" value={redirectTo} />
        {stores.map((store) => (
          <Button key={store.id} type="submit" name="store" value={store.id} variant="secondary">
            {store.name}
          </Button>
        ))}
      </Form>
    </Card>
  );
}
