import { Button, Select } from "@multitenant/ui";
import { Form, useLocation, useNavigation, useSubmit } from "react-router";

import type { AdminStore } from "~/lib/admin-data";
import { ALL_STORES } from "~/lib/store-scope";
import { useHydrated } from "~/lib/use-hydrated";

export interface StoreSwitcherProps {
  stores: readonly Pick<AdminStore, "id" | "name" | "is_active">[];
  storeId: number | null;
}

export function StoreSwitcher({ stores, storeId }: StoreSwitcherProps) {
  const location = useLocation();
  const submit = useSubmit();
  const navigation = useNavigation();
  const switching = navigation.formAction === "/store-scope";
  const hydrated = useHydrated();

  return (
    <Form
      method="post"
      action="/store-scope"
      className="flex items-center gap-2"
      onChange={(event) => submit(event.currentTarget)}
    >
      <input type="hidden" name="redirect_to" value={location.pathname} />
      <label htmlFor="store-scope" className="text-caption text-ink-mute">
        Sklep
      </label>
      <Select
        id="store-scope"
        name="store"
        defaultValue={storeId === null ? ALL_STORES : String(storeId)}
        key={storeId ?? ALL_STORES}
        disabled={switching}
        className="h-8 w-auto min-w-44 rounded-full text-body-sm"
      >
        <option value={ALL_STORES}>Wszystkie sklepy</option>
        {stores.map((store) => (
          <option key={store.id} value={store.id}>
            {store.is_active ? store.name : `${store.name} (nieaktywny)`}
          </option>
        ))}
      </Select>
      {!hydrated && (
        <Button type="submit" variant="secondary" size="sm">
          Zmień
        </Button>
      )}
    </Form>
  );
}
