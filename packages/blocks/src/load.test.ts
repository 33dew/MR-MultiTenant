import { createApiClient } from "@multitenant/api-client";
import { describe, expect, it, vi } from "vitest";

import { loadBlockData, toBlockCategories, toBlockProduct } from "./load";
import type { BlockSources } from "./sources";

function product(slug: string) {
  return {
    id: slug.length,
    slug,
    name: `Produkt ${slug}`,
    sku: slug.toUpperCase(),
    price: { amount: 4500, currency: "PLN" as const },
    availability: "in_stock" as const,
    stock_quantity: 5,
    images: [],
  };
}

function page(data: unknown[]) {
  return { data, meta: { current_page: 1, last_page: 1, per_page: data.length, total: data.length } };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function client(respond: (url: URL) => Response) {
  const requests: URL[] = [];
  const api = createApiClient<"X-Store-Domain">({
    baseUrl: "http://api.test",
    scope: { "X-Store-Domain": "druk.test" },
    fetch: async (request) => {
      const url = new URL(request.url);
      requests.push(url);

      return respond(url);
    },
  });

  return { api, requests };
}

const sources: BlockSources = {
  categories: [],
  products: ["smok", "hex", "brak"],
  lists: [{ key: "newest", source: "newest", category: null, limit: 4 }],
  media: [],
};

function media(id: number, alt = "") {
  return {
    id,
    url: `/m/${id}/1600.webp`,
    alt,
    width: 1600,
    height: 1200,
    focal_point: null,
    variants: [
      { width: 400, height: 300, url: `/m/${id}/400.webp` },
      { width: 1600, height: 1200, url: `/m/${id}/1600.webp` },
    ],
  };
}

function image(id: number, url: string, alt: string, position: number) {
  return { id, media_id: id, url, alt, position, media: { ...media(id, alt), url } };
}

const options = { preset: "druk" as const, locale: "pl-PL", signal: new AbortController().signal };

describe("loadBlockData", () => {
  it("loads picked products in one request and lists in their own", async () => {
    const { api, requests } = client((url) => {
      if (url.pathname.endsWith("/v1/categories")) {
        return json({ data: [{ id: 1, name: "Dom", slug: "dom", children: [] }] });
      }

      return url.searchParams.has("slugs[]")
        ? json(page([product("hex"), product("smok")]))
        : json(page([product("lampka"), product("hex")]));
    });

    const data = await loadBlockData(api, sources, options);
    const batch = requests.find((url) => url.searchParams.has("slugs[]"));

    expect(requests.filter((url) => url.pathname.endsWith("/v1/products"))).toHaveLength(2);
    expect(batch?.searchParams.getAll("slugs[]")).toEqual(["smok", "hex", "brak"]);
    expect(batch?.searchParams.get("per_page")).toBe("3");
    expect(Object.keys(data.products).sort()).toEqual(["hex", "lampka", "smok"]);
    expect(data.lists).toEqual({ newest: ["lampka", "hex"] });
    expect(data.categories).toEqual([{ slug: "dom", name: "Dom", href: "/c/dom", children: [] }]);
  });

  it("skips the batch request when nothing is picked", async () => {
    const { api, requests } = client(() => json(page([])));

    await loadBlockData(api, { categories: [], products: [], lists: [], media: [] }, options);

    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toMatch(/\/v1\/categories$/);
  });

  it("degrades a failing source to an empty one and reports it", async () => {
    const onSourceError = vi.fn();
    const { api } = client((url) =>
      url.searchParams.has("slugs[]") ? json({ message: "Błąd" }, 500) : json(page([product("hex")])),
    );

    const data = await loadBlockData(api, sources, {
      ...options,
      categories: async () => [],
      onSourceError,
    });

    expect(data.lists).toEqual({ newest: ["hex"] });
    expect(Object.keys(data.products)).toEqual(["hex"]);
    expect(onSourceError).toHaveBeenCalledWith("picked products", expect.anything());
  });

  it("loads the images of the page in one request", async () => {
    const { api, requests } = client((url) =>
      url.pathname.endsWith("/v1/media") ? json({ data: [media(7, "Smok")] }) : json(page([])),
    );

    const data = await loadBlockData(
      api,
      { categories: [], products: [], lists: [], media: [7, 9] },
      { ...options, categories: async () => [] },
    );
    const mediaRequest = requests.find((url) => url.pathname.endsWith("/v1/media"));

    expect(mediaRequest?.searchParams.getAll("ids[]")).toEqual(["7", "9"]);
    expect(data.media).toEqual({
      "7": {
        id: 7,
        url: "/m/7/1600.webp",
        alt: "Smok",
        width: 1600,
        height: 1200,
        focalPoint: null,
        variants: media(7).variants,
      },
    });
  });

  it("lets the caller load images another way, e.g. drafts in the admin preview", async () => {
    const { api, requests } = client(() => json(page([])));
    const loadMedia = vi.fn(async (ids: readonly number[]) => ids.map((id) => media(id)));

    const data = await loadBlockData(
      api,
      { categories: [], products: [], lists: [], media: [3] },
      { ...options, categories: async () => [], media: loadMedia },
    );

    expect(loadMedia).toHaveBeenCalledWith([3]);
    expect(Object.keys(data.media)).toEqual(["3"]);
    expect(requests).toHaveLength(0);
  });

  it("stays quiet about missing sources", async () => {
    const onSourceError = vi.fn();
    const { api } = client(() => json({ message: "Nie znaleziono" }, 404));

    const data = await loadBlockData(api, sources, { ...options, onSourceError });

    expect(data.products).toEqual({});
    expect(onSourceError).not.toHaveBeenCalled();
  });
});

describe("block data mapping", () => {
  it("keeps the category tree with links", () => {
    expect(
      toBlockCategories([
        { name: "Dom", slug: "dom", children: [{ name: "Doniczki", slug: "doniczki" }] },
      ]),
    ).toEqual([
      {
        slug: "dom",
        name: "Dom",
        href: "/c/dom",
        children: [{ slug: "doniczki", name: "Doniczki", href: "/c/doniczki", children: [] }],
      },
    ]);
  });

  it("uses the first image by position", () => {
    const mapped = toBlockProduct({
      ...product("hex"),
      images: [
        image(2, "/b.jpg", "Bok", 2),
        image(1, "/a.jpg", "Przód", 1),
      ],
    });

    expect(mapped).toMatchObject({ href: "/p/hex", image: { src: "/a.jpg", alt: "Przód" } });
    expect(toBlockProduct({ ...product("smok"), images: undefined }).image).toBeNull();
  });
});
