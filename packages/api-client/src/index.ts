import type { components } from "./schema";

export { type ApiClient, type ApiClientOptions, createApiClient, unwrap } from "./client";
export {
  ApiError,
  ApiUnavailableError,
  isApiError,
  type ValidationErrors,
} from "./errors";
export type { components, operations, paths } from "./schema";

export type Schemas = components["schemas"];
export type StoreResource = Schemas["StoreResource"];
