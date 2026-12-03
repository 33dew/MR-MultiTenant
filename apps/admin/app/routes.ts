import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  layout("routes/admin-layout.tsx", [
    index("routes/dashboard.tsx"),
    route("store-scope", "routes/store-scope.ts"),
    route("products", "routes/products.tsx"),
    route("products/new", "routes/products.new.tsx"),
    route("products/:id", "routes/products.edit.tsx"),
    route("categories", "routes/categories.tsx"),
    route("categories/:id", "routes/categories.edit.tsx"),
    route("orders", "routes/orders.tsx"),
    route("orders/:id", "routes/orders.detail.tsx"),
    route("customers", "routes/customers.tsx"),
    route("customers/:id", "routes/customers.detail.tsx"),
    route("stores", "routes/stores.tsx"),
    route("stores/new", "routes/stores.new.tsx"),
    route("stores/:id", "routes/stores.edit.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.ts"),
  route("styleguide", "routes/styleguide.tsx"),
] satisfies RouteConfig;
