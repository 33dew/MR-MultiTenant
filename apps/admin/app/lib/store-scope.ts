export const ALL_STORES = "all";

export function parseStoreScope(
  value: FormDataEntryValue | null,
  storeIds: readonly number[],
): number | null | undefined {
  if (value === ALL_STORES) {
    return null;
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return undefined;
  }

  const id = Number(value);

  return storeIds.includes(id) ? id : undefined;
}

export function sectionPath(value: FormDataEntryValue | null): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  const [section] = value.slice(1).split(/[/?#\\]/);

  return section === undefined || section === "" || !/^[a-z-]+$/.test(section)
    ? "/"
    : `/${section}`;
}

export const STORE_SCOPE_CHANGED =
  "Wybrany sklep zmienił się w innej karcie, więc niczego nie zapisano. Sprawdź sklep i wprowadź zmiany ponownie.";

export function scopeMatches(value: FormDataEntryValue | null, storeId: number): boolean {
  return value === String(storeId);
}

export function productLocation(
  product: { id: number; stores?: ReadonlyArray<{ id: number }> },
  storeId: number | null,
): string {
  const visibleInScope =
    storeId === null || (product.stores ?? []).some((store) => store.id === storeId);

  return visibleInScope ? `/products/${product.id}` : "/products";
}
