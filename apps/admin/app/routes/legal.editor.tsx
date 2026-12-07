import { isConflict } from "@multitenant/api-client";
import { Alert, Badge, Input, RichText, TextareaField, TextField } from "@multitenant/ui";
import { data, Form, Link } from "react-router";

import { FailureAlert, SubmitButton } from "~/components/form-parts";
import { pageTitleClassName } from "~/components/page-header";
import { panelTitleClassName } from "~/components/panel";
import { getLegalHistory, getLegalVersion, previewLegal, publishLegal } from "~/legal/legal.server";
import {
  earliestEffectiveDate,
  isLegalType,
  LEGAL_BODY_MAX,
  LEGAL_STOREFRONT_PATHS,
  LEGAL_TITLE_MAX,
  legalEditorHref,
  parseLegalForm,
  warsawToday,
} from "~/legal/legal-data";
import {
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { crumbs } from "~/lib/crumbs";
import { conflict, failureFor, invalidForm } from "~/lib/form-errors";
import { formDefaults, formValues } from "~/lib/form-values";
import { formatDate, formatDateTime } from "~/lib/format";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/legal.editor";

function routeTarget(context: Route.LoaderArgs["context"], params: Route.LoaderArgs["params"]) {
  const store = adminOf(context).stores.find((item) => String(item.id) === params.storeId);

  if (store === undefined || !isLegalType(params.type)) {
    notFound();
  }

  return { store, type: params.type };
}

function requestedVersion(url: URL): number | null {
  const value = url.searchParams.get("wersja") ?? "";

  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

export async function loader({ context, params, request, url }: Route.LoaderArgs) {
  const { api } = adminOf(context);
  const { store, type } = routeTarget(context, params);
  const versionNumber = requestedVersion(url);
  const [history, viewed] = await orRouteError(
    Promise.all([
      getLegalHistory(api, store.id, type, request.signal),
      versionNumber === null
        ? Promise.resolve(null)
        : getLegalVersion(api, store.id, type, versionNumber, request.signal),
    ]),
  );
  const today = warsawToday();

  return {
    store: { id: store.id, name: store.name },
    history,
    viewed,
    today,
    earliest: earliestEffectiveDate(history.latest, today),
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ history }) => [
  { label: "Dokumenty prawne", href: "/legal" },
  { label: history.latest?.title ?? history.default_title },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(loaderData?.history.latest?.title ?? "Dokument prawny") }];
}

export async function action({ context, params, request }: Route.ActionArgs) {
  const { api, session } = adminOf(context);
  const { store, type } = routeTarget(context, params);
  const form = await request.formData();
  const intent = form.get("intent");

  try {
    if (intent === "preview") {
      const body = form.get("body");

      return {
        preview: await previewLegal(api, typeof body === "string" ? body : ""),
        values: formValues(form),
      };
    }

    const parsed = parseLegalForm(form, warsawToday());

    if (!parsed.ok) {
      return data(invalidForm(parsed.errors, form), { status: 422 });
    }

    const document = await publishLegal(api, store.id, type, parsed.draft);

    return redirectWithFlash(session, legalEditorHref(store.id, type), {
      tone: "success",
      message: `Opublikowano wersję ${document.version}. Obowiązuje od ${formatDate(document.effective_from)}.`,
    });
  } catch (error) {
    if (isConflict(error, "legal_document_changed")) {
      return data(
        conflict(
          "Ktoś opublikował nowszą wersję w czasie Twojej edycji. Twój tekst jest nadal w formularzu: skopiuj go, wczytaj aktualną wersję i nanieś zmiany jeszcze raz.",
          form,
        ),
        { status: 409 },
      );
    }

    return formFailure(error, form);
  }
}

export default function LegalEditor({ loaderData, actionData }: Route.ComponentProps) {
  const { store, history, viewed, today, earliest } = loaderData;
  const failure = actionData !== undefined && "status" in actionData ? actionData : undefined;
  const previewed = actionData !== undefined && "preview" in actionData ? actionData : null;
  const preview = previewed?.preview ?? null;
  const publishFailure = failureFor(failure, "publish", "preview");
  const values = formDefaults(publishFailure?.values ?? previewed?.values);
  const latest = history.latest;
  const nextVersion = (latest?.version ?? 0) + 1;
  const shown = viewed ?? latest;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={pageTitleClassName}>{latest?.title ?? history.default_title}</h1>
          {latest?.is_template === true && (
            <Badge tone="warning" mark="half">
              Szablon do uzupełnienia
            </Badge>
          )}
        </div>
        <span className="text-xs text-ink-2">
          {store.name} · <span className="mono">{LEGAL_STOREFRONT_PATHS[history.type]}</span>
          {history.current_version !== null && ` · obowiązuje wersja ${history.current_version}`}
        </span>
      </header>

      {latest?.is_template === true && (
        <Alert tone="warning" title="To szablon, nie gotowy dokument">
          Uzupełnij fragmenty oznaczone [UZUPEŁNIJ] danymi sklepu i sprawdź całość z prawnikiem.
          Opublikowanie zmian utworzy wersję {nextVersion}, która nie będzie już oznaczona jako
          szablon.
        </Alert>
      )}
      <FailureAlert failure={failure} />

      <div className="flex flex-wrap items-start gap-5">
        <Form
          method="post"
          className="flex min-w-0 flex-[3_1_34rem] flex-col gap-4 border border-line bg-surface p-4"
        >
          <h2 className={panelTitleClassName}>Nowa wersja {nextVersion}</h2>
          <input type="hidden" name="version" value={latest?.version ?? 0} />
          <TextField
            label="Tytuł"
            name="title"
            required
            maxLength={LEGAL_TITLE_MAX}
            defaultValue={values.text("title", latest?.title ?? history.default_title)}
            error={publishFailure?.errors.title}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="legal-effective-from" className="text-xs font-semibold">
              Obowiązuje od
            </label>
            <Input
              id="legal-effective-from"
              type="date"
              name="effective_from"
              required
              min={earliest}
              defaultValue={values.text("effective_from", earliest)}
              invalid={publishFailure?.errors.effective_from !== undefined}
              aria-describedby="legal-effective-from-hint"
              className="w-44"
            />
            <span id="legal-effective-from-hint" className="text-xs text-ink-2">
              {publishFailure?.errors.effective_from ??
                (earliest === today
                  ? "Zmianę regulaminu ogłoś z wyprzedzeniem, zwykle 14 dni."
                  : `Najwcześniej od ${formatDate(earliest)}, bo wtedy wchodzi zapowiedziana wersja.`)}
            </span>
          </div>
          <TextareaField
            label="Treść"
            hint="Markdown: ## nagłówek, **pogrubienie**, - lista, [tekst](https://adres). HTML nie jest obsługiwany."
            name="body"
            required
            rows={24}
            maxLength={LEGAL_BODY_MAX}
            defaultValue={values.text("body", latest?.body ?? "")}
            error={publishFailure?.errors.body}
            className="mono text-[0.8125rem]"
          />
          <div className="flex flex-wrap gap-2">
            <SubmitButton intent="publish" pendingLabel="Publikowanie…" size="sm">
              Opublikuj wersję {nextVersion}
            </SubmitButton>
            <SubmitButton
              intent="preview"
              pendingLabel="Wczytywanie…"
              variant="secondary"
              size="sm"
            >
              Podgląd
            </SubmitButton>
          </div>
        </Form>

        <div className="flex min-w-0 flex-[2_1_24rem] flex-col gap-5">
          <section
            aria-labelledby="legal-preview-title"
            className="flex flex-col gap-3 border border-line bg-surface p-4"
          >
            <h2 id="legal-preview-title" className={panelTitleClassName}>
              {preview !== null
                ? "Podgląd zmian"
                : shown === null
                  ? "Podgląd"
                  : `Wersja ${shown.version} · od ${formatDate(shown.effective_from)}`}
            </h2>
            {preview !== null ? (
              <RichText html={preview} className="text-sm" />
            ) : shown === null ? (
              <p className="text-xs text-ink-2">Ten dokument nie ma jeszcze żadnej wersji.</p>
            ) : (
              <RichText html={shown.html} className="text-sm" />
            )}
          </section>

          <section
            aria-labelledby="legal-history-title"
            className="flex flex-col gap-2 border border-line bg-surface p-4"
          >
            <h2 id="legal-history-title" className={panelTitleClassName}>
              Historia wersji
            </h2>
            {history.versions.length === 0 ? (
              <p className="text-xs text-ink-2">Brak wersji.</p>
            ) : (
              <ol className="m-0 flex list-none flex-col p-0 text-xs">
                {history.versions.map((version) => (
                  <li
                    key={version.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-t border-line py-2 first:border-0"
                  >
                    <Link
                      to={legalEditorHref(store.id, history.type, version.version)}
                      aria-current={shown?.version === version.version ? "true" : undefined}
                      className="no-underline hover:underline aria-[current=true]:font-semibold"
                    >
                      <span className="mono">v{version.version}</span> · od{" "}
                      {formatDate(version.effective_from)}
                    </Link>
                    <span className="text-ink-3">
                      {version.version === history.current_version
                        ? "obowiązuje"
                        : version.version > (history.current_version ?? 0)
                          ? "zapowiedziana"
                          : "archiwalna"}
                      {version.is_template && " · szablon"}
                      {version.created_at !== null && ` · ${formatDateTime(version.created_at)}`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
