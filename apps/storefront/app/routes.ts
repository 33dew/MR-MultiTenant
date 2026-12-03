import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  layout("routes/store-layout.tsx", [
    index("routes/home.tsx"),
    route("c/:slug", "routes/category.tsx"),
    route("katalog", "routes/catalogue.tsx"),
    route("szukaj", "routes/search.tsx"),
    route("zdjecia", "routes/photo-credits.tsx"),
    route("p/:slug", "routes/product.tsx"),
    route("logowanie", "routes/login.tsx"),
    route("rejestracja", "routes/register.tsx"),
    route("wyloguj", "routes/logout.ts"),
    route("koszyk", "routes/cart.tsx"),
    route("zamowienie", "routes/checkout.tsx"),
    route("zamowienie/potwierdzenie", "routes/order-confirmation.tsx"),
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
