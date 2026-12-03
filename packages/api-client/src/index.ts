import type { components } from "./schema";

export { type ApiClient, type ApiClientOptions, createApiClient, unwrap } from "./client";
export {
  ApiError,
  ApiUnavailableError,
  type ConflictReason,
  isApiError,
  isConflict,
  type ValidationErrors,
} from "./errors";
export type { components, operations, paths } from "./schema";
export type { ScopedPaths } from "./scoped-paths";

export type Schemas = components["schemas"];
export type StoreResource = Schemas["StoreResource"];
export type Money = Schemas["MoneyResource"];
