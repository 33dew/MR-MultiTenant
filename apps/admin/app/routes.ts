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
    route("customers", "routes/customers.tsx", [route(":id", "routes/customers.detail.tsx")]),
    route("pages", "routes/pages.tsx"),
    route("pages/:storeId/:slug", "routes/pages.editor.tsx"),
    route("pages/:storeId/:slug/preview", "routes/pages.preview.ts"),
    route("stores", "routes/stores.tsx", [
      route("new", "routes/stores.new.tsx"),
      route(":id", "routes/stores.edit.tsx"),
    ]),
    route("*", "routes/not-found.tsx"),
  ]),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.ts"),
  route("color-scheme", "routes/color-scheme.ts"),
  route("styleguide", "routes/styleguide.tsx"),
] satisfies RouteConfig;
