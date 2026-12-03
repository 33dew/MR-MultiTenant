import { isApiError, type Schemas, unwrap } from "@multitenant/api-client";
import {
  createContext,
  data,
  type MiddlewareFunction,
  type RouterContextProvider,
  redirect,
} from "react-router";

import type { AdminStore } from "./admin-data";
import { type AdminApi, adminApi } from "./api.server";
import type { Flash } from "./flash";
import { toFormFailure } from "./form-errors";
import { loginHref } from "./redirects";
import {
  type AdminSession,
  commitSession,
  commitStoreScope,
  destroySession,
  sessionFrom,
  storeScopeFrom,
  tokenOf,
} from "./session.server";

export type AdminUser = Schemas["UserResource"];

export interface AdminRequest {
  api: AdminApi;
  session: AdminSession;
  user: AdminUser;
  stores: AdminStore[];
  store: AdminStore | null;
}

const adminContext = createContext<AdminRequest>();

export async function signOutHeaders(session: AdminSession): Promise<Headers> {
  const headers = new Headers();

  headers.append("Set-Cookie", await destroySession(session));
  headers.append("Set-Cookie", await commitStoreScope(null));

  return headers;
}

async function signedOut(session: AdminSession, url: URL): Promise<Response> {
  return redirect(loginHref(url), { headers: await signOutHeaders(session) });
}

export const adminMiddleware: MiddlewareFunction<Response> = async (
  { request, url, context },
  next,
) => {
  const session = await sessionFrom(request);
  const snapshot = JSON.stringify(session.data);
  const token = tokenOf(session);

  if (token === null) {
    throw await signedOut(session, url);
  }

  const unscoped = adminApi({ request, token, storeId: null });
  let user: AdminUser;
  let stores: AdminStore[];

  try {
    [{ data: user }, { data: stores }] = await Promise.all([
      unwrap(unscoped.GET("/v1/admin/me", { signal: request.signal })),
      unwrap(unscoped.GET("/v1/admin/stores", { signal: request.signal })),
    ]);
  } catch (error) {
    if (isApiError(error, 401)) {
      throw await signedOut(session, url);
    }

    throw routeError(error);
  }

  const storeId = await storeScopeFrom(request);
  const store = stores.find(({ id }) => id === storeId) ?? null;

  context.set(adminContext, {
    api: adminApi({ request, token, storeId: store?.id ?? null }),
    session,
    user,
    stores,
    store,
  });

  const response = await next();

  if (response.status === 401) {
    return signedOut(session, url);
  }

  if (JSON.stringify(session.data) !== snapshot) {
    response.headers.append("Set-Cookie", await commitSession(session));
  }

  if (storeId !== null && store === null) {
    response.headers.append("Set-Cookie", await commitStoreScope(null));
  }

  return response;
};

export function adminOf(context: Readonly<RouterContextProvider>): AdminRequest {
  return context.get(adminContext);
}

export function redirectWithFlash(
  session: AdminSession,
  to: string,
  flash: Flash,
): ReturnType<typeof redirect> {
  session.flash("flash", flash);
  return redirect(to);
}

export function notFound(): never {
  throw data(null, { status: 404, statusText: "Not Found" });
}

function routeError(error: unknown): unknown {
  if (isApiError(error, 404)) {
    return data(null, { status: 404, statusText: "Not Found" });
  }

  if (isApiError(error, 401) || isApiError(error, 403)) {
    return data(null, { status: error.status, statusText: "Unauthorized" });
  }

  return error;
}

export async function orRouteError<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw routeError(error);
  }
}

export function formFailure(error: unknown, values?: FormData) {
  const failure = toFormFailure(error, values);

  if (failure === null) {
    throw routeError(error);
  }

  return data(failure, { status: failure.status });
}
