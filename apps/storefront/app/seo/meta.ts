import { formatPageTitle } from "@multitenant/ui";

import type { SharingImage, Storefront } from "~/store/storefront";

export type MetaDescriptor =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }
  | { tagName: "link"; rel: string; href: string };

export type SeoStore = Pick<Storefront, "name" | "url" | "locale" | "logoUrl" | "seo">;

export interface PageMeta {
  title: string;
  description?: string | null;
  path?: string;
  canonicalPath?: string;
  image?: string | null;
  type?: "website" | "product";
  noindex?: boolean;
}

export function pageTitle(
  store: Pick<SeoStore, "name" | "seo"> | undefined,
  title: string,
): string {
  return store === undefined ? title : formatPageTitle(store.seo.titleTemplate, title, store.name);
}

export function absoluteUrl(store: Pick<SeoStore, "url">, path: string): string | null {
  return store.url === null ? null : new URL(path, store.url).toString();
}

export function robotsContent(store: Pick<SeoStore, "seo"> | undefined, noindex = false): string {
  if (store !== undefined && !store.seo.indexable) {
    return "noindex, nofollow";
  }

  return noindex ? "noindex, follow" : "index, follow";
}

function ogLocale(locale: string): string {
  const [language = "pl", region] = locale.split("-");

  return `${language.toLowerCase()}_${(region ?? language).toUpperCase()}`;
}

function present(value: string | null | undefined): value is string {
  return value !== undefined && value !== null && value.trim() !== "";
}

function sharingImageDetails(image: SharingImage): MetaDescriptor[] {
  return [
    ...(image.width === null ? [] : [{ property: "og:image:width", content: String(image.width) }]),
    ...(image.height === null
      ? []
      : [{ property: "og:image:height", content: String(image.height) }]),
    ...(present(image.alt)
      ? [
          { property: "og:image:alt", content: image.alt },
          { name: "twitter:image:alt", content: image.alt },
        ]
      : []),
  ];
}

export function pageMeta(store: SeoStore | undefined, page: PageMeta): MetaDescriptor[] {
  const title = pageTitle(store, page.title);
  const descriptors: MetaDescriptor[] = [{ title }];
  const description = present(page.description) ? page.description : store?.seo.description;

  if (present(description)) {
    descriptors.push({ name: "description", content: description });
  }

  descriptors.push({ name: "robots", content: robotsContent(store, page.noindex) });

  if (store === undefined) {
    return descriptors;
  }

  const canonicalPath = page.canonicalPath ?? page.path;
  const canonical = canonicalPath === undefined ? null : absoluteUrl(store, canonicalPath);
  const pageUrl = page.path === undefined ? null : absoluteUrl(store, page.path);
  const sharing = present(page.image) ? null : store.seo.image;
  const image = [page.image, sharing?.url, store.logoUrl].find(present);

  if (canonical !== null) {
    descriptors.push({ tagName: "link", rel: "canonical", href: canonical });
  }

  descriptors.push(
    { property: "og:title", content: title },
    { property: "og:type", content: page.type ?? "website" },
    { property: "og:site_name", content: store.name },
    { property: "og:locale", content: ogLocale(store.locale) },
  );

  if (canonical !== null || pageUrl !== null) {
    descriptors.push({ property: "og:url", content: canonical ?? pageUrl ?? "" });
  }

  if (present(description)) {
    descriptors.push({ property: "og:description", content: description });
  }

  if (image !== undefined) {
    descriptors.push({ property: "og:image", content: image });
  }

  if (sharing !== null) {
    descriptors.push(...sharingImageDetails(sharing));
  }

  descriptors.push(
    { name: "twitter:card", content: image === undefined ? "summary" : "summary_large_image" },
    { name: "twitter:title", content: title },
  );

  if (present(description)) {
    descriptors.push({ name: "twitter:description", content: description });
  }

  if (image !== undefined) {
    descriptors.push({ name: "twitter:image", content: image });
  }

  return descriptors;
}
