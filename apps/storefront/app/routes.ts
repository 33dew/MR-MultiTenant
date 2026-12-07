import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

import { LEGAL_PATHS } from "./legal/legal";

export default [
  route("sitemap.xml", "routes/sitemap.ts"),
  route("sitemaps/:file", "routes/sitemap-file.ts"),
  route("robots.txt", "routes/robots.ts"),
  route("llms.txt", "routes/llms.ts"),
  route("llms-full.txt", "routes/llms-full.ts"),
  route("newsletter/wypisz/jednym-kliknieciem", "routes/newsletter-one-click.ts"),
  layout("routes/store-layout.tsx", [
    index("routes/home.tsx"),
    route("c/:slug", "routes/category.tsx"),
    route("katalog", "routes/catalogue.tsx"),
    route("szukaj", "routes/search.tsx"),
    route("p/:slug", "routes/product.tsx"),
    route("logowanie", "routes/login.tsx"),
    route("rejestracja", "routes/register.tsx"),
    route("wyloguj", "routes/logout.ts"),
    route("koszyk", "routes/cart.tsx"),
    route("zamowienie", "routes/checkout.tsx"),
    route("zamowienie/potwierdzenie", "routes/order-confirmation.tsx"),
    route("newsletter", "routes/newsletter.tsx"),
    route("newsletter/potwierdz", "routes/newsletter-confirm.tsx"),
    route("newsletter/wypisz", "routes/newsletter-unsubscribe.tsx"),
    ...Object.entries(LEGAL_PATHS).map(([type, path]) =>
      route(path.slice(1), "routes/legal.tsx", { id: `routes/legal-${type}` }),
    ),
    route("konto", "routes/account-layout.tsx", [
      index("routes/account.tsx"),
      route("zamowienia", "routes/account-orders.tsx"),
      route("zamowienia/:number", "routes/account-order.tsx"),
      route("adresy", "routes/account-addresses.tsx"),
      route("adresy/:id", "routes/account-address.tsx"),
    ]),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
