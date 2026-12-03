import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  layout("routes/store-layout.tsx", [
    index("routes/home.tsx"),
    route("c/:slug", "routes/category.tsx"),
    route("szukaj", "routes/search.tsx"),
    route("p/:slug", "routes/product.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
