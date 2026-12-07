import { ApiError } from "@multitenant/api-client";
import {
  type BlockData,
  collectBlockSources,
  defaultHomePage,
  exceedsMediaLimit,
  MAX_PAGE_MEDIA,
  normalizePage,
  type PageDocument,
} from "@multitenant/blocks";
import { Alert, Badge, Button, buttonClassName, Input, storeThemePreset } from "@multitenant/ui";
import type { Data } from "@puckeditor/core";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { data, useBlocker, useFetcher, useRevalidator } from "react-router";

import { categoryTree } from "~/categories/categories.server";
import { adminOf, notFound, orRouteError } from "~/lib/admin.server";
import { crumbs } from "~/lib/crumbs";
import { formatDateTime } from "~/lib/format";
import { useHydrated } from "~/lib/use-hydrated";
import { mediaLoader } from "~/media/media.server";
import { MediaCacheProvider } from "~/media/media-field";
import { pageTitle } from "~/navigation";
import { blockSourcesKey } from "~/pages/block-sources";
import { categoryOptions, editorConfig, productOptions } from "~/pages/editor-config";
import {
  type EditorResult,
  parseEditorRequest,
  TITLE_MAX_LENGTH,
  titleError,
} from "~/pages/editor-request";
import { confirmedSnapshot, loadedSnapshot, type SubmittedEdit } from "~/pages/editor-snapshot";
import { defaultPageTitle, HOME_PAGE_SLUG, PAGE_SLUG, pageStatus } from "~/pages/page-status";
import { findPage, publishPage, savePage, unpublishPage } from "~/pages/pages.server";
import { previewBlockData } from "~/pages/preview-data.server";
import { listStoreProducts } from "~/products/products.server";

import type { Route } from "./+types/pages.editor";
import type { action as previewAction } from "./pages.preview";

const TOO_MANY_MEDIA = `Strona może mieć najwyżej ${MAX_PAGE_MEDIA} zdjęć. Usuń część zdjęć z bloków, aby ją zapisać.`;

const PageEditor = lazy(() => import("~/pages/page-editor.client"));

const PREVIEW_DELAY_MS = 400;

function routeStore(context: Route.LoaderArgs["context"], params: Route.LoaderArgs["params"]) {
  const store = adminOf(context).stores.find((item) => String(item.id) === params.storeId);

  if (store === undefined || !PAGE_SLUG.test(params.slug)) {
    notFound();
  }

  return store;
}

function emptyPage(): PageDocument {
  return { root: { props: {} }, content: [] };
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const { api } = adminOf(context);
  const store = routeStore(context, params);
  const [page, tree, products] = await orRouteError(
    Promise.all([
      findPage(api, store.id, params.slug, request.signal),
      categoryTree(api, store.id, request.signal),
      listStoreProducts(api, store.id, request.signal),
    ]),
  );
  const preset = storeThemePreset({ preset: store.theme.preset });
  const document =
    page !== null
      ? normalizePage(page.draft)
      : params.slug === HOME_PAGE_SLUG
        ? defaultHomePage(preset)
        : emptyPage();
  const metadata = await orRouteError(
    previewBlockData(
      store,
      collectBlockSources(document),
      request,
      mediaLoader(api, request.signal),
    ),
  );
  const host = (store.domains ?? []).find((domain) => domain.is_primary)?.host ?? null;

  return {
    store: { id: store.id, name: store.name, theme: store.theme, host },
    slug: params.slug,
    page:
      page === null
        ? null
        : {
            title: page.title,
            version: page.version,
            is_published: page.is_published,
            has_unpublished_changes: page.has_unpublished_changes,
            published_version: page.published_version,
            published_at: page.published_at,
            updated_at: page.updated_at,
          },
    document,
    metadata,
    options: { categories: categoryOptions(tree), products: productOptions(store.id, products) },
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ store, slug, page }) => [
  { label: "Strony", href: "/pages" },
  { label: store.name },
  { label: page?.title ?? defaultPageTitle(slug) },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: pageTitle(
        loaderData === undefined
          ? "Strona"
          : `${loaderData.page?.title ?? defaultPageTitle(loaderData.slug)} · ${loaderData.store.name}`,
      ),
    },
  ];
}

function failure(
  intent: EditorResult["intent"],
  reason: "page_changed" | "invalid",
  message: string,
  errors: Record<string, string> = {},
  status = reason === "page_changed" ? 409 : 422,
) {
  return data<EditorResult>({ ok: false, intent, reason, message, errors }, { status });
}

export async function action({ context, params, request }: Route.ActionArgs) {
  const { api } = adminOf(context);
  const store = routeStore(context, params);
  const parsed = parseEditorRequest(await request.json().catch(() => null));

  if (parsed === null) {
    return failure(null, "invalid", "Nieprawidłowe żądanie edytora. Odśwież stronę.");
  }

  const { intent, title, dirty, data: document } = parsed;
  let { version } = parsed;

  try {
    if (intent === "unpublish") {
      const page = await unpublishPage(api, store.id, params.slug);

      return data<EditorResult>({ ok: true, intent, version: page.version });
    }

    if (intent === "save" || dirty || version === 0) {
      const invalidTitle = titleError(title);

      if (invalidTitle !== null) {
        return failure(intent, "invalid", invalidTitle, { title: invalidTitle });
      }

      if (exceedsMediaLimit(document)) {
        return failure(intent, "invalid", TOO_MANY_MEDIA, { data: TOO_MANY_MEDIA });
      }

      version = (await savePage(api, store.id, params.slug, { title, version, data: document }))
        .version;
    }

    if (intent === "publish") {
      version = (await publishPage(api, store.id, params.slug, version)).version;
    }

    return data<EditorResult>({ ok: true, intent, version });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return failure(intent, "page_changed", error.message);
    }

    if (error instanceof ApiError && error.status === 422) {
      const errors = Object.fromEntries(
        Object.entries(error.validationErrors).flatMap(([field, [message]]) =>
          message === undefined ? [] : [[field, message]],
        ),
      );

      return failure(
        intent,
        "invalid",
        "Strona nie przeszła walidacji. Sprawdź bloki i spróbuj ponownie.",
        errors,
      );
    }

    throw error;
  }
}

const successMessages = {
  save: "Zapisano szkic.",
  publish: "Opublikowano stronę. Sklep pokazuje ją od teraz.",
  unpublish: "Wycofano publikację. Sklep pokazuje układ domyślny.",
} as const;

function canonical(document: Data | PageDocument): string {
  return JSON.stringify(normalizePage(document));
}

function pendingIntent(json: unknown): string | null {
  return typeof json === "object" && json !== null && "intent" in json ? String(json.intent) : null;
}

export default function PageEditorRoute({ loaderData }: Route.ComponentProps) {
  const { store, slug, page, document, metadata, options } = loaderData;
  const hydrated = useHydrated();
  const fetcher = useFetcher<EditorResult>();
  const previewFetcher = useFetcher<typeof previewAction>();
  const revalidator = useRevalidator();
  const config = useMemo(() => editorConfig(options), [options]);
  const current = useRef<PageDocument>(document);
  const submitted = useRef<string | null>(null);
  const submittedEdit = useRef<SubmittedEdit | null>(null);
  const [snapshot, setSnapshot] = useState(() => loadedSnapshot(page, slug));
  const saved = useRef(canonical(document));
  const [dirty, setDirty] = useState(false);
  const [tooManyMedia, setTooManyMedia] = useState(() => exceedsMediaLimit(document));
  const [title, setTitle] = useState(snapshot.title);
  const [editorKey, setEditorKey] = useState(0);
  const [reloading, setReloading] = useState(false);
  const reloadStarted = useRef(false);
  const [fetchedPreview, setFetchedPreview] = useState(false);
  const sourcesKey = useRef(blockSourcesKey(collectBlockSources(document)));
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleChanged = title.trim() !== snapshot.title;
  const unsaved = dirty || titleChanged;
  const busy = fetcher.state !== "idle" || reloading;
  const pending = fetcher.state === "idle" ? null : pendingIntent(fetcher.json);
  const [result, setResult] = useState<EditorResult | null>(null);
  const theme = useMemo(
    () => ({
      preset: store.theme.preset,
      accent: store.theme.accent,
      accentDark: store.theme.accent_dark,
    }),
    [store.theme],
  );
  const status = pageStatus(page);
  const [previewData, setPreviewData] = useState<BlockData | null>(null);
  const previewFailure =
    fetchedPreview && previewFetcher.state === "idle" && previewFetcher.data?.ok === false
      ? previewFetcher.data.message
      : null;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsaved && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!unsaved) {
      return;
    }

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => {
    if (fetcher.state !== "idle" || fetcher.data === undefined) {
      return;
    }

    const result = fetcher.data;
    const edit = submittedEdit.current;

    setResult(result);
    setSnapshot((previous) => confirmedSnapshot(previous, edit, result));

    if (result.ok && submitted.current !== null) {
      saved.current = submitted.current;
      setDirty(canonical(current.current) !== submitted.current);
    }

    submitted.current = null;
    submittedEdit.current = null;
  }, [fetcher.state, fetcher.data]);

  useEffect(() => {
    if (!reloading) {
      return;
    }

    if (revalidator.state !== "idle") {
      reloadStarted.current = true;
      return;
    }

    if (reloadStarted.current) {
      reloadStarted.current = false;
      current.current = document;
      sourcesKey.current = blockSourcesKey(collectBlockSources(document));
      setFetchedPreview(false);
      setPreviewData(null);
      saved.current = canonical(document);
      setDirty(false);
      setTooManyMedia(exceedsMediaLimit(document));
      const loaded = loadedSnapshot(page, slug);
      setSnapshot(loaded);
      setTitle(loaded.title);
      setResult(null);
      setEditorKey((key) => key + 1);
      setReloading(false);
    }
  }, [reloading, revalidator.state, document, page, slug]);

  useEffect(() => {
    if (previewFetcher.state === "idle" && previewFetcher.data?.ok === true) {
      setPreviewData(previewFetcher.data.data);
    }
  }, [previewFetcher.state, previewFetcher.data]);

  useEffect(
    () => () => {
      if (previewTimer.current !== null) {
        clearTimeout(previewTimer.current);
      }
    },
    [],
  );

  const onChange = (next: Data) => {
    const normalized = normalizePage(next);
    const sources = collectBlockSources(normalized);
    const key = blockSourcesKey(sources);

    current.current = normalized;
    setDirty(JSON.stringify(normalized) !== saved.current);
    setTooManyMedia(exceedsMediaLimit(normalized));

    if (key !== sourcesKey.current) {
      sourcesKey.current = key;

      if (previewTimer.current !== null) {
        clearTimeout(previewTimer.current);
      }

      previewTimer.current = setTimeout(() => {
        setFetchedPreview(true);
        const body = {
          categories: sources.categories,
          products: sources.products,
          lists: sources.lists.map((list) => ({ ...list })),
          media: sources.media,
        };

        previewFetcher.submit(body, {
          method: "post",
          encType: "application/json",
          action: `/pages/${store.id}/${slug}/preview`,
          defaultShouldRevalidate: false,
        });
      }, PREVIEW_DELAY_MS);
    }
  };

  const submit = (intent: "save" | "publish" | "unpublish") => {
    submitted.current = intent === "unpublish" ? null : canonical(current.current);
    submittedEdit.current = { intent, title: title.trim() };
    fetcher.submit(
      {
        intent,
        title: title.trim(),
        version: snapshot.version,
        dirty: unsaved,
        data: JSON.parse(canonical(current.current)),
      },
      { method: "post", encType: "application/json" },
    );
  };

  const reload = () => {
    setReloading(true);
    revalidator.revalidate();
  };

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="flex flex-wrap items-center gap-2.5 text-[1.375rem] leading-[1.15] font-[780] tracking-[-0.01em]">
            {page?.title ?? defaultPageTitle(slug)}
            <Badge tone={status.tone} mark={status.mark}>
              {status.label}
            </Badge>
          </h1>
          <p className="text-xs text-ink-2">
            {store.name} · <span className="mono">/{slug === HOME_PAGE_SLUG ? "" : slug}</span>
            {page === null
              ? " · strona nie jest jeszcze zapisana, sklep pokazuje układ domyślny stylu"
              : ` · szkic v${page.version}`}
            {page?.published_version !== null && page?.published_version !== undefined && (
              <>
                {` · opublikowana v${page.published_version}`}
                {page.published_at !== null && `, ${formatDateTime(page.published_at)}`}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="page-title" className="text-xs font-semibold">
              Tytuł strony
            </label>
            <Input
              id="page-title"
              value={title}
              maxLength={TITLE_MAX_LENGTH}
              invalid={result?.ok === false && result.errors.title !== undefined}
              onChange={(event) => setTitle(event.target.value)}
              className="w-56!"
            />
          </div>
          {store.host !== null && (
            <a
              href={`//${store.host}/`}
              target="_blank"
              rel="noreferrer"
              className={buttonClassName({ variant: "ghost", size: "sm" })}
            >
              Zobacz w sklepie
            </a>
          )}
          {page?.is_published === true && (
            <Button
              variant="ghost"
              size="sm"
              disabled={!hydrated || busy}
              onClick={() => submit("unpublish")}
            >
              Wycofaj publikację
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={!hydrated || busy || tooManyMedia || (!unsaved && snapshot.version > 0)}
            onClick={() => submit("save")}
          >
            {pending === "save" ? "Zapisywanie…" : "Zapisz szkic"}
          </Button>
          <Button
            size="sm"
            disabled={
              !hydrated ||
              busy ||
              tooManyMedia ||
              (!unsaved && page?.has_unpublished_changes === false)
            }
            onClick={() => submit("publish")}
          >
            {pending === "publish" ? "Publikowanie…" : "Opublikuj"}
          </Button>
        </div>
      </div>

      <p role="status" aria-label="Stan zapisu" className="min-h-4 text-xs">
        {busy ? null : unsaved ? (
          <span className="text-ink-2">Niezapisane zmiany</span>
        ) : result?.ok === true ? (
          <span className="font-semibold text-ok">{successMessages[result.intent]}</span>
        ) : null}
      </p>

      {tooManyMedia && (
        <Alert tone="warning" title="Za dużo zdjęć na stronie">
          {TOO_MANY_MEDIA}
        </Alert>
      )}
      {result?.ok === false && result.reason === "page_changed" && (
        <Alert tone="warning" title="Ktoś zmienił tę stronę w międzyczasie">
          <span className="flex flex-wrap items-center gap-3">
            Twoje zmiany nie zostały zapisane. Wczytaj aktualną wersję, aby edytować dalej; zmiany z
            tej karty przepadną.
            <Button variant="secondary" size="sm" disabled={busy} onClick={reload}>
              Wczytaj aktualną wersję
            </Button>
          </span>
        </Alert>
      )}
      {result?.ok === false && result.reason === "invalid" && (
        <Alert tone="danger" title={result.message}>
          {Object.entries(result.errors)
            .filter(([field]) => field !== "title")
            .map(([field, message]) => (
              <span key={field} className="block">
                <span className="mono">{field}</span>: {message}
              </span>
            ))}
        </Alert>
      )}
      {previewFailure !== null && (
        <Alert tone="warning" title="Podgląd nie jest aktualny">
          {previewFailure}
        </Alert>
      )}
      {blocker.state === "blocked" && (
        <Alert tone="warning" title="Masz niezapisane zmiany">
          <span className="flex flex-wrap items-center gap-3">
            Jeśli wyjdziesz teraz, zmiany na stronie przepadną.
            <Button variant="secondary" size="sm" onClick={() => blocker.reset()}>
              Zostań
            </Button>
            <Button variant="danger" size="sm" onClick={() => blocker.proceed()}>
              Wyjdź bez zapisu
            </Button>
          </span>
        </Alert>
      )}

      <div className="h-[calc(100dvh-12rem)] min-h-[36rem] overflow-hidden border border-line bg-surface">
        {hydrated ? (
          <MediaCacheProvider initial={metadata.media}>
            <Suspense fallback={<EditorPlaceholder label="Ładowanie edytora…" />}>
              <PageEditor
                key={editorKey}
                config={config}
                initial={document}
                metadata={previewData ?? metadata}
                theme={theme}
                title={`${store.name} · ${title}`}
                onChange={onChange}
              />
            </Suspense>
          </MediaCacheProvider>
        ) : (
          <EditorPlaceholder label="Edytor stron działa po załadowaniu skryptów." />
        )}
      </div>
    </div>
  );
}

function EditorPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6 text-ink-2" aria-busy="true">
      {label}
    </div>
  );
}
