import { ApiUnavailableError, isApiError } from "@multitenant/api-client";
import { data } from "react-router";

export interface StoreNotFound {
  host: string;
}

const GATEWAY_STATUSES = new Set([502, 503, 504]);

export function storeLoadError(error: unknown, host: string): unknown {
  if (isApiError(error, 404)) {
    return data<StoreNotFound>({ host }, { status: 404, statusText: "Store Not Found" });
  }

  if (
    error instanceof ApiUnavailableError ||
    (isApiError(error) && GATEWAY_STATUSES.has(error.status))
  ) {
    return data(null, { status: 503, statusText: "Service Unavailable" });
  }

  return error;
}
