import { isApiError } from "@multitenant/api-client";
import { buttonClassName, cx, EmptyState, Input, SearchIcon, TextField } from "@multitenant/ui";
import { useEffect } from "react";
import { data, Form, Link, useNavigate, useRevalidator, useSearchParams } from "react-router";

import { AdminPagination } from "~/components/admin-pagination";
import { DeleteForm, FailureAlert, SubmitButton } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import { panelTitleClassName } from "~/components/panel";
import { adminOf, formFailure, orRouteError, redirectWithFlash } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
import { formatDateTime } from "~/lib/format";
import { deleteConfirmed } from "~/lib/forms";
import { useHydrated } from "~/lib/use-hydrated";
import { FocalPointEditor } from "~/media/focal-point";
import {
  deleteMedia,
  getMedia,
  listMedia,
  retryMedia,
  updateMedia,
  uploadedFiles,
  uploadMedia,
} from "~/media/media.server";
import {
  formatBytes,
  MEDIA_ACCEPT,
  MEDIA_MAX_FILES,
  MEDIA_PAGE_SIZE,
  MEDIA_STATUS_LABELS,
  mediaLabel,
  parseMediaFilters,
  parseMediaIds,
} from "~/media/media-data";
import { MediaThumbnail } from "~/media/media-thumbnail";
import { MediaUploader } from "~/media/media-uploader";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/media";

export const handle = section("Media", "/media");

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api } = adminOf(context);
  const filters = parseMediaFilters(url.searchParams);
  const [selectedId] = parseMediaIds([url.searchParams.get("id")], 1);
  const [library, selected] = await orRouteError(
    Promise.all([
      listMedia(api, filters, request.signal),
      selectedId === undefined
        ? Promise.resolve(null)
        : getMedia(api, selectedId, request.signal).catch((error: unknown) => {
            if (isApiError(error, 404)) {
              return null;
            }

            throw error;
          }),
    ]),
  );

  return { filters, ...library, selected };
}

export function meta() {
  return [{ title: pageTitle("Media") }];
}

function percent(value: FormDataEntryValue | null): number | null {
  return typeof value === "string" && /^\d{1,3}$/.test(value) && Number(value) <= 100
    ? Number(value)
    : null;
}

function returnTo(form: FormData, id?: number): string {
  const params = new URLSearchParams();
  const search = form.get("q");
  const page = form.get("page");

  if (typeof search === "string" && search !== "") {
    params.set("q", search);
  }

  if (typeof page === "string" && /^[2-9]\d{0,5}$|^1\d{1,5}$/.test(page)) {
    params.set("page", page);
  }

  if (id !== undefined) {
    params.set("id", String(id));
  }

  const query = params.toString();

  return query === "" ? "/media" : `/media?${query}`;
}

async function perform(form: FormData, context: Route.ActionArgs["context"]) {
  const { api, session } = adminOf(context);
  const intent = form.get("intent");
  const [id] = parseMediaIds([form.get("id")], 1);

  if (intent === "upload") {
    const files = uploadedFiles(form);

    if (files.length === 0 || files.length > MEDIA_MAX_FILES) {
      return data(invalidForm({ files: `Wybierz od 1 do ${MEDIA_MAX_FILES} zdjęć.` }, form), {
        status: 422,
      });
    }

    const items = await uploadMedia(api, files);

    return redirectWithFlash(session, returnTo(form, items[0]?.id), {
      tone: "success",
      message: items.length === 1 ? "Dodano zdjęcie." : `Dodano zdjęcia: ${items.length}.`,
    });
  }

  if (id === undefined) {
    return data(invalidForm({ id: "Wybierz zdjęcie." }, form), { status: 422 });
  }

  if (intent === "retry") {
    await retryMedia(api, id);

    return redirectWithFlash(session, returnTo(form, id), {
      tone: "success",
      message: "Zdjęcie wróciło do przetwarzania.",
    });
  }

  if (intent === "delete") {
    if (!deleteConfirmed(form)) {
      return data(conflict("Potwierdź usunięcie zdjęcia.", form), { status: 409 });
    }

    await deleteMedia(api, id);

    return redirectWithFlash(session, returnTo(form), {
      tone: "success",
      message: "Usunięto zdjęcie z biblioteki.",
    });
  }

  const alt = form.get("alt");
  const x = percent(form.get("focal_x"));
  const y = percent(form.get("focal_y"));

  await updateMedia(api, id, {
    alt: typeof alt === "string" ? alt.trim() : "",
    focal_point: x === null || y === null ? null : { x, y },
  });

  return redirectWithFlash(session, returnTo(form, id), {
    tone: "success",
    message: "Zapisano zmiany w zdjęciu.",
  });
}

export async function action({ context, request }: Route.ActionArgs) {
  const form = await request.formData();

  try {
    return await perform(form, context);
  } catch (error) {
    return formFailure(error, form);
  }
}

function SearchForm({ search }: { search: string }) {
  return (
    <Form method="get" role="search" className="flex flex-wrap gap-2">
      <span className="relative min-w-0 flex-[1_1_16rem]">
        <label htmlFor="media-search" className="sr-only">
          Szukaj po nazwie pliku lub opisie
        </label>
        <SearchIcon
          size={16}
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
        />
        <Input
          id="media-search"
          type="search"
          name="q"
          maxLength={100}
          defaultValue={search}
          placeholder="Nazwa pliku lub opis"
          className="pl-8"
        />
      </span>
      <button type="submit" className={buttonClassName({ variant: "secondary", size: "sm" })}>
        Szukaj
      </button>
    </Form>
  );
}

function UploadForm({ error }: { error: string | undefined }) {
  return (
    <Form
      method="post"
      encType="multipart/form-data"
      className="flex flex-wrap items-end gap-3 border border-dashed border-line-strong px-4 py-3"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label htmlFor="media-files" className="text-xs font-semibold">
          Nowe zdjęcia{" "}
          <span className="font-normal text-ink-3">
            JPG, PNG, WebP lub AVIF, do 10 MB, maks. {MEDIA_MAX_FILES} naraz
          </span>
        </label>
        <input
          id="media-files"
          type="file"
          name="files"
          multiple
          required
          accept={MEDIA_ACCEPT}
          aria-invalid={error !== undefined}
          className="text-xs"
        />
        {error !== undefined && <p className="text-xs font-semibold text-err">{error}</p>}
      </div>
      <SubmitButton intent="upload" pendingLabel="Wysyłanie…" variant="secondary" size="sm">
        Wyślij
      </SubmitButton>
    </Form>
  );
}

export default function Media({ loaderData, actionData }: Route.ComponentProps) {
  const { filters, items, meta, selected } = loaderData;
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [searchParams] = useSearchParams();
  const linkTo = (id: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("id", String(id));

    return `?${next.toString()}`;
  };
  const from = items.length === 0 ? null : (meta.current_page - 1) * MEDIA_PAGE_SIZE + 1;
  const editFailure = failureFor(actionData, "save", "delete", "retry");
  const processing =
    items.some((item) => item.status === "processing") || selected?.status === "processing";

  useEffect(() => {
    if (!processing || revalidator.state !== "idle") {
      return;
    }

    const timer = setTimeout(() => void revalidator.revalidate(), 2000);

    return () => clearTimeout(timer);
  }, [processing, revalidator]);

  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="flex min-w-0 flex-[3_1_37rem] flex-col gap-3">
        <PageHeader
          title="Media"
          count={<span className="mono">{meta.total}</span>}
          description="Wspólna biblioteka zdjęć dla produktów i stron wszystkich sklepów."
        />
        <SearchForm search={filters.search} />
        {hydrated ? (
          <MediaUploader
            onUploaded={(uploaded) => {
              const [first] = uploaded;

              if (first === undefined) {
                revalidator.revalidate();
              } else {
                void navigate(`/media?id=${first.id}`);
              }
            }}
          />
        ) : (
          <UploadForm error={failureFor(actionData, "upload")?.errors.files} />
        )}

        {items.length === 0 ? (
          <EmptyState
            eyebrow="0 wyników"
            title={
              filters.search === ""
                ? "Biblioteka jest pusta."
                : "Brak zdjęć pasujących do wyszukiwania."
            }
          />
        ) : (
          <div className="border border-line bg-surface">
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 p-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    to={linkTo(item.id)}
                    preventScrollReset
                    aria-current={selected?.id === item.id ? "true" : undefined}
                    className="flex flex-col gap-1 text-ink no-underline"
                  >
                    <span
                      className={cx(
                        "block aspect-square overflow-hidden border bg-sunk",
                        selected?.id === item.id
                          ? "border-ink outline-2 -outline-offset-3 outline-ink"
                          : "border-line",
                      )}
                    >
                      <MediaThumbnail item={item} />
                    </span>
                    <span className="truncate text-xs">{mediaLabel(item)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <AdminPagination
              current={meta.current_page}
              last={meta.last_page}
              total={meta.total}
              from={from}
              to={from === null ? null : from + items.length - 1}
            />
          </div>
        )}
      </section>

      <aside
        aria-labelledby="media-details-title"
        className="flex min-w-0 flex-[1_1_20rem] flex-col gap-3 border border-line bg-surface p-4"
      >
        <h2 id="media-details-title" className={panelTitleClassName}>
          {selected === null ? "Szczegóły" : selected.original_name}
        </h2>
        {selected === null ? (
          <p className="text-xs text-ink-2">
            Wybierz zdjęcie, aby zmienić jego opis lub je usunąć.
          </p>
        ) : (
          <>
            <FailureAlert failure={editFailure} />
            <Form key={selected.id} method="post" className="flex flex-col gap-3">
              <input type="hidden" name="id" value={selected.id} />
              <input type="hidden" name="q" value={filters.search} />
              <input type="hidden" name="page" value={filters.page} />
              <FocalPointEditor item={selected} />
              <TextField
                label="Opis zdjęcia (alt)"
                hint="Co widać na zdjęciu. Używany, gdy blok lub produkt nie ma własnego opisu."
                name="alt"
                maxLength={255}
                defaultValue={selected.alt}
                error={editFailure?.errors.alt}
              />
              <SubmitButton
                intent="save"
                pendingLabel="Zapisywanie…"
                size="sm"
                className="self-start"
              >
                Zapisz
              </SubmitButton>
            </Form>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-line pt-3 text-xs">
              <dt className="text-ink-3">Wymiary</dt>
              <dd className="mono">
                {selected.width === null || selected.height === null
                  ? "—"
                  : `${selected.width} × ${selected.height}`}
              </dd>
              <dt className="text-ink-3">Rozmiar</dt>
              <dd className="mono">{formatBytes(selected.size)}</dd>
              <dt className="text-ink-3">Status</dt>
              <dd className={selected.status === "failed" ? "font-semibold text-err" : undefined}>
                {MEDIA_STATUS_LABELS[selected.status]}
              </dd>
              <dt className="text-ink-3">Warianty</dt>
              <dd className="mono">
                {selected.variants.map((variant) => `${variant.width}w`).join(" · ") || "—"}
              </dd>
              <dt className="text-ink-3">Dodano</dt>
              <dd>{selected.created_at === null ? "—" : formatDateTime(selected.created_at)}</dd>
            </dl>
            {selected.status === "failed" && (
              <Form
                method="post"
                className="flex flex-col items-start gap-2 border-t border-line pt-3"
              >
                <p className="text-xs text-ink-2">
                  Nie udało się przygotować wariantów. Zdjęcia nie można użyć, dopóki przetwarzanie
                  się nie powiedzie.
                </p>
                <input type="hidden" name="id" value={selected.id} />
                <input type="hidden" name="q" value={filters.search} />
                <input type="hidden" name="page" value={filters.page} />
                <SubmitButton
                  intent="retry"
                  pendingLabel="Ponawianie…"
                  variant="secondary"
                  size="sm"
                >
                  Ponów przetwarzanie
                </SubmitButton>
              </Form>
            )}
            <div className="border-t border-line pt-3">
              <DeleteForm
                label="Usuń z biblioteki"
                confirmation="Usunąć to zdjęcie? Nie da się usunąć zdjęcia użytego w produkcie lub na opublikowanej stronie."
                hiddenFields={{
                  id: String(selected.id),
                  q: filters.search,
                  page: String(filters.page),
                }}
                align="start"
              />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
