import { Button, Select } from "@multitenant/ui";
import { Form, useLocation, useNavigation, useSubmit } from "react-router";

import type { LayoutStore } from "~/lib/admin-data";
import { ALL_STORES } from "~/lib/store-scope";
import { useHydrated } from "~/lib/use-hydrated";

export interface StoreSwitcherProps {
  stores: readonly Pick<LayoutStore, "id" | "name" | "is_active">[];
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
      <label htmlFor="store-scope" className="text-xs text-ink-2">
        Sklep
      </label>
      <Select
        id="store-scope"
        name="store"
        defaultValue={storeId === null ? ALL_STORES : String(storeId)}
        key={storeId ?? ALL_STORES}
        disabled={switching}
        wrapperClassName="w-44 sm:w-50"
        className="h-7.5 font-semibold"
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
