import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  layout("routes/admin-layout.tsx", [
    index("routes/dashboard.tsx"),
    route("products", "routes/products.tsx"),
    route("categories", "routes/categories.tsx"),
    route("orders", "routes/orders.tsx"),
    route("customers", "routes/customers.tsx"),
    route("stores", "routes/stores.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
  route("styleguide", "routes/styleguide.tsx"),
] satisfies RouteConfig;
