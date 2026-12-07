export type ValidationErrors = Record<string, string[]>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function messageFrom(body: unknown): string | null {
  return isRecord(body) && typeof body.message === "string" && body.message !== ""
    ? body.message
    : null;
}

function validationErrorsFrom(body: unknown): ValidationErrors {
  if (!isRecord(body) || !isRecord(body.errors)) {
    return {};
  }

  const errors: ValidationErrors = {};

  for (const [field, messages] of Object.entries(body.errors)) {
    if (Array.isArray(messages)) {
      errors[field] = messages.filter((message): message is string => typeof message === "string");
    }
  }

  return errors;
}

function reasonFrom(body: unknown): string | null {
  return isRecord(body) && typeof body.reason === "string" && body.reason !== ""
    ? body.reason
    : null;
}

function retryAfterFrom(value: string | null): number | null {
  return value !== null && /^\d{1,6}$/.test(value.trim()) ? Number(value.trim()) : null;
}

export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly status: number,
    message: string,
    readonly validationErrors: ValidationErrors = {},
    readonly retryAfter: number | null = null,
    readonly reason: string | null = null,
  ) {
    super(message);
  }

  static fromResponse(response: Response, body: unknown): ApiError {
    const message =
      messageFrom(body) ??
      (response.statusText || `API request failed with status ${response.status}.`);

    return new ApiError(
      response.status,
      message,
      validationErrorsFrom(body),
      retryAfterFrom(response.headers.get("Retry-After")),
      response.status === 409 ? reasonFrom(body) : null,
    );
  }
}

export class ApiUnavailableError extends Error {
  override readonly name = "ApiUnavailableError";

  constructor(cause: unknown) {
    super("The API could not be reached.", { cause });
  }
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status);
}

export type ConflictReason =
  | "cart_changed"
  | "cart_checked_out"
  | "primary_store_required"
  | "store_has_orders"
  | "category_has_children"
  | "invalid_order_transition"
  | "page_changed"
  | "media_in_use"
  | "legal_document_changed"
  | "legal_acceptance_outdated"
  | "media_not_failed";

export function isConflict(error: unknown, reason?: ConflictReason): error is ApiError {
  return isApiError(error, 409) && (reason === undefined || error.reason === reason);
}
