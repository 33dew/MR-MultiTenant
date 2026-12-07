import type { IconProps } from "@multitenant/ui";
import type { ComponentType } from "react";

import {
  CategoriesIcon,
  CustomersIcon,
  DashboardIcon,
  LegalIcon,
  MediaIcon,
  NewsletterIcon,
  OrdersIcon,
  PagesIcon,
  ProductsIcon,
  StoresIcon,
} from "./components/admin-icons";

export type NavigationCounter = "paidOrders";

export interface NavigationItem {
  to: string;
  label: string;
  icon: ComponentType<IconProps>;
  counter?: NavigationCounter;
}

export const navigation: readonly NavigationItem[] = [
  { to: "/", label: "Dashboard", icon: DashboardIcon },
  { to: "/orders", label: "Zamówienia", icon: OrdersIcon, counter: "paidOrders" },
  { to: "/products", label: "Produkty", icon: ProductsIcon },
  { to: "/categories", label: "Kategorie", icon: CategoriesIcon },
  { to: "/customers", label: "Klienci", icon: CustomersIcon },
  { to: "/pages", label: "Strony", icon: PagesIcon },
  { to: "/media", label: "Media", icon: MediaIcon },
  { to: "/newsletter", label: "Newsletter", icon: NewsletterIcon },
  { to: "/legal", label: "Dokumenty prawne", icon: LegalIcon },
  { to: "/stores", label: "Sklepy", icon: StoresIcon },
];

export const APP_NAME = "Panel administracyjny";

export function pageTitle(page: string): string {
  return `${page} · ${APP_NAME}`;
}
