import type { MediaItem, MediaListResult } from "./media-data";

export type UploadResult =
  | { ok: true; items: MediaItem[] }
  | { ok: false; message: string; errors: Record<string, string> };

export interface MediaQuery {
  search?: string;
  page?: number;
  ids?: readonly number[];
}

export function mediaApiUrl({ search = "", page = 1, ids = [] }: MediaQuery): string {
  const params = new URLSearchParams();

  for (const id of ids) {
    params.append("ids", String(id));
  }

  if (search.trim() !== "") {
    params.set("q", search.trim());
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query === "" ? "/media/api" : `/media/api?${query}`;
}

export async function fetchMedia(
  query: MediaQuery,
  signal?: AbortSignal,
): Promise<MediaListResult> {
  const response = await fetch(mediaApiUrl(query), {
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Media request failed with status ${response.status}.`);
  }

  return (await response.json()) as MediaListResult;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseUploadResult(status: number, body: unknown): UploadResult {
  if (status >= 200 && status < 300 && isRecord(body) && Array.isArray(body.items)) {
    return { ok: true, items: body.items as MediaItem[] };
  }

  const errors: Record<string, string> = {};

  if (isRecord(body) && isRecord(body.errors)) {
    for (const [field, message] of Object.entries(body.errors)) {
      if (typeof message === "string") {
        errors[field] = message;
      }
    }
  }

  const message =
    isRecord(body) && typeof body.message === "string" && body.message !== ""
      ? body.message
      : status === 413
        ? "Plik jest za duży, aby go wysłać."
        : "Nie udało się wysłać zdjęć. Spróbuj ponownie.";

  return { ok: false, message, errors };
}

export const UPLOAD_CONCURRENCY = 3;

export interface UploadSummary {
  items: MediaItem[];
  problems: string[];
}

export type SendFile = (
  file: File,
  onProgress: (fraction: number) => void,
) => Promise<UploadResult>;

export function uploadFile(
  file: File,
  onProgress: (fraction: number) => void,
): Promise<UploadResult> {
  const body = new FormData();
  body.append("files", file);

  return new Promise((resolve) => {
    const request = new XMLHttpRequest();

    request.open("POST", "/media/api");
    request.responseType = "json";
    request.setRequestHeader("Accept", "application/json");
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total);
      }
    });
    request.addEventListener("load", () => {
      onProgress(1);
      resolve(parseUploadResult(request.status, request.response));
    });
    request.addEventListener("error", () => resolve(parseUploadResult(0, null)));
    request.send(body);
  });
}

function problemsOf(file: File, result: UploadResult): string[] {
  if (result.ok) {
    return [];
  }

  const messages = Object.values(result.errors);

  return (messages.length === 0 ? [result.message] : messages).map(
    (message) => `${file.name}: ${message}`,
  );
}

export async function uploadMedia(
  files: readonly File[],
  onProgress: (fraction: number) => void,
  send: SendFile = uploadFile,
): Promise<UploadSummary> {
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const loaded = files.map(() => 0);
  const results: Array<UploadResult | undefined> = files.map(() => undefined);
  let next = 0;

  const report = () => {
    onProgress(total === 0 ? 1 : loaded.reduce((sum, bytes) => sum + bytes, 0) / total);
  };

  async function worker(): Promise<void> {
    for (let index = next++; index < files.length; index = next++) {
      const file = files[index];

      if (file === undefined) {
        return;
      }

      results[index] = await send(file, (fraction) => {
        loaded[index] = fraction * file.size;
        report();
      });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(UPLOAD_CONCURRENCY, files.length) }, () => worker()),
  );

  return files.reduce<UploadSummary>(
    (summary, file, index) => {
      const result = results[index] ?? parseUploadResult(0, null);

      return {
        items: result.ok ? [...summary.items, ...result.items] : summary.items,
        problems: [...summary.problems, ...problemsOf(file, result)],
      };
    },
    { items: [], problems: [] },
  );
}

export async function saveMediaAlt(
  id: number,
  alt: string,
): Promise<{ ok: true; item: MediaItem } | { ok: false; message: string }> {
  const response = await fetch(`/media/api/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ alt }),
  });
  const body: unknown = await response.json().catch(() => null);

  if (response.ok && isRecord(body) && isRecord(body.item)) {
    return { ok: true, item: body.item as unknown as MediaItem };
  }

  return {
    ok: false,
    message:
      isRecord(body) && typeof body.message === "string"
        ? body.message
        : "Nie udało się zapisać opisu.",
  };
}
