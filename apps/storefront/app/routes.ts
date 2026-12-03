import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  layout("routes/store-layout.tsx", [
    index("routes/home.tsx"),
    route("c/:slug", "routes/category.tsx"),
    route("szukaj", "routes/search.tsx"),
    route("p/:slug", "routes/product.tsx"),
    route("logowanie", "routes/login.tsx"),
    route("rejestracja", "routes/register.tsx"),
    route("wyloguj", "routes/logout.ts"),
    route("konto", "routes/account-layout.tsx", [index("routes/account.tsx")]),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
