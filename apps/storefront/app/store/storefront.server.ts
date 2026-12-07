import { isApiError, unwrap } from "@multitenant/api-client";
import {
  createContext,
  data,
  type MiddlewareFunction,
  type RouterContextProvider,
  redirect,
} from "react-router";

import type { Flash } from "~/account/flash";
import { customerLoginHref, LOGOUT_PATH } from "~/account/paths";
import {
  type CartSession,
  commitCartCookie,
  createCartSession,
  readCartCookie,
} from "~/cart/cart-session.server";
import { fetchCategories } from "~/catalogue/catalogue.server";
import type { Category } from "~/catalogue/categories";
import { clearConfirmation } from "~/checkout/confirmation.server";
import { type StorefrontApi, storefrontApi } from "~/lib/api.server";
import {
  commitSession,
  destroySession,
  flashCookie,
  sessionFrom,
  signIn,
  tokenOf,
} from "~/lib/session.server";
import { isSiteFile } from "~/seo/site-files";

import { storeHostFromRequest } from "./host";
import { storeLoadError } from "./load-error";
import { type Storefront, toStorefront } from "./storefront";

export interface CustomerRequest {
  api: StorefrontApi;
  signedIn: boolean;
  cart: CartSession;
  signIn: (token: string) => StorefrontApi;
  signOut: () => void;
  flash: (flash: Flash) => void;
  takeFlash: () => Flash | null;
}

export interface StorefrontRequest extends CustomerRequest {
  store: Storefront;
  categories: () => Promise<Category[]>;
}

const customerContext = createContext<CustomerRequest>();
const storeContext = createContext<Pick<StorefrontRequest, "store" | "categories">>();

function needsStore(request: Request, url: URL): boolean {
  return !(request.method === "POST" && url.pathname === LOGOUT_PATH);
}

export const resolveStorefront: MiddlewareFunction<Response> = async (
  { request, url, context },
  next,
) => {
  const host = storeHostFromRequest(request);
  const session = await sessionFrom(request);
  const snapshot = JSON.stringify(session.data);
  const token = tokenOf(session, host);

  if (token === null) {
    session.unset("token");
  }

  const api = storefrontApi(host, request, token);
  const cart = createCartSession(api, await readCartCookie(request, host), request.signal);
  const incomingFlash = await flashCookie.read(request);
  let outgoingFlash: Flash | null | undefined;
  let flashTaken = false;
  let signedOut = false;

  context.set(customerContext, {
    api,
    signedIn: token !== null,
    cart,
    signIn: (issued) => {
      signIn(session, issued, host);
      return storefrontApi(host, request, issued);
    },
    signOut: () => {
      session.unset("token");
      cart.reset();
      signedOut = true;
    },
    flash: (flash) => {
      outgoingFlash = flash;
    },
    takeFlash: () => {
      flashTaken = true;
      return incomingFlash;
    },
  });

  if (needsStore(request, url)) {
    try {
      const { data: store } = await unwrap(api.GET("/v1/store", { signal: request.signal }));
      let categories: Promise<Category[]> | undefined;

      context.set(storeContext, {
        store: toStorefront(store),
        categories: () => {
          categories ??= fetchCategories(api, request.signal);
          return categories;
        },
      });
    } catch (error) {
      throw storeLoadError(error, host);
    }
  }

  const response = await next();
  const sessionChanged = JSON.stringify(session.data) !== snapshot;

  if (response.status === 401 && token !== null) {
    const headers = new Headers({ "Cache-Control": "private, no-store" });

    headers.append("Set-Cookie", await destroySession(session));
    headers.append("Set-Cookie", await commitCartCookie(null, host));
    headers.append("Set-Cookie", await clearConfirmation());

    return redirect(customerLoginHref(url), { headers });
  }

  if (sessionChanged) {
    response.headers.append(
      "Set-Cookie",
      session.has("token") ? await commitSession(session) : await destroySession(session),
    );
  }

  const cartChanged = cart.changed && !isSiteFile(url.pathname);

  if (cartChanged) {
    response.headers.append("Set-Cookie", await commitCartCookie(cart.stored, host));
  }

  if (signedOut) {
    response.headers.append("Set-Cookie", await clearConfirmation());
  }

  if (outgoingFlash !== undefined) {
    response.headers.append("Set-Cookie", await flashCookie.commit(outgoingFlash));
  } else if (flashTaken && incomingFlash !== null) {
    response.headers.append("Set-Cookie", await flashCookie.commit(null));
  }

  if (
    token !== null ||
    sessionChanged ||
    cart.id !== null ||
    cartChanged ||
    incomingFlash !== null ||
    outgoingFlash !== undefined
  ) {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
};

export function customerOf(context: Readonly<RouterContextProvider>): CustomerRequest {
  return context.get(customerContext);
}

export function storefrontOf(context: Readonly<RouterContextProvider>): StorefrontRequest {
  return { ...context.get(customerContext), ...context.get(storeContext) };
}

export async function orSignedOut<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (isApiError(error, 401)) {
      throw data(null, { status: 401, statusText: "Unauthorized" });
    }

    throw error;
  }
}
