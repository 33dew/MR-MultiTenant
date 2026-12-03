export interface NavigationItem {
  to: string;
  label: string;
}

export const navigation: readonly NavigationItem[] = [
  { to: "/", label: "Dashboard" },
  { to: "/products", label: "Produkty" },
  { to: "/categories", label: "Kategorie" },
  { to: "/orders", label: "Zamówienia" },
  { to: "/customers", label: "Klienci" },
  { to: "/stores", label: "Sklepy" },
];

export const APP_NAME = "Panel administracyjny";

export function pageTitle(page: string): string {
  return `${page} · ${APP_NAME}`;
}
