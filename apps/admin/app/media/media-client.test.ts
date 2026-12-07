import { describe, expect, it } from "vitest";

import {
  mediaApiUrl,
  parseUploadResult,
  type SendFile,
  UPLOAD_CONCURRENCY,
  type UploadResult,
  uploadMedia,
} from "./media-client";
import type { MediaItem } from "./media-data";

describe("mediaApiUrl", () => {
  it("builds the library query", () => {
    expect(mediaApiUrl({})).toBe("/media/api");
    expect(mediaApiUrl({ search: " smok ", page: 2 })).toBe("/media/api?q=smok&page=2");
    expect(mediaApiUrl({ ids: [3, 4] })).toBe("/media/api?ids=3&ids=4");
  });
});

describe("parseUploadResult", () => {
  it("returns the uploaded items", () => {
    expect(parseUploadResult(200, { ok: true, items: [] })).toEqual({ ok: true, items: [] });
  });

  it("keeps the validation messages of every file", () => {
    expect(
      parseUploadResult(422, {
        ok: false,
        message: "Plik nie jest zdjęciem.",
        errors: { "files.0": "Plik nie jest zdjęciem.", files: 3 },
      }),
    ).toEqual({
      ok: false,
      message: "Plik nie jest zdjęciem.",
      errors: { "files.0": "Plik nie jest zdjęciem." },
    });
  });

  it("explains failures without a message", () => {
    expect(parseUploadResult(413, null)).toMatchObject({
      ok: false,
      message: expect.stringContaining("za duży"),
    });
    expect(parseUploadResult(0, null)).toMatchObject({
      ok: false,
      message: expect.stringContaining("Spróbuj"),
    });
  });
});

describe("uploadMedia", () => {
  const megabytes = (count: number) => new Uint8Array(count * 1024 * 1024);

  it("sends every file in its own request with limited concurrency", async () => {
    const files = [1, 2, 3, 4, 5].map(
      (index) => new File([megabytes(9)], `${index}.jpg`, { type: "image/jpeg" }),
    );
    let running = 0;
    let peak = 0;
    const sent: string[][] = [];
    const progress: number[] = [];
    const send: SendFile = async (file, onProgress) => {
      running += 1;
      peak = Math.max(peak, running);
      sent.push([file.name]);
      await new Promise((resolve) => setTimeout(resolve, 1));
      onProgress(1);
      running -= 1;

      return { ok: true, items: [{ id: Number.parseInt(file.name, 10) } as MediaItem] };
    };

    const result = await uploadMedia(files, (fraction) => progress.push(fraction), send);

    expect(result.items.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5]);
    expect(result.problems).toEqual([]);
    expect(sent).toHaveLength(5);
    expect(peak).toBe(UPLOAD_CONCURRENCY);
    expect(progress.at(-1)).toBe(1);
  });

  it("keeps the uploaded files when another one fails", async () => {
    const files = [new File(["a"], "a.jpg"), new File(["b"], "b.jpg")];
    const send: SendFile = async (file): Promise<UploadResult> =>
      file.name === "a.jpg"
        ? { ok: true, items: [{ id: 1 } as MediaItem] }
        : { ok: false, message: "Za duży.", errors: { "files.0": "Plik jest uszkodzony." } };

    const result = await uploadMedia(files, () => undefined, send);

    expect(result.items.map(({ id }) => id)).toEqual([1]);
    expect(result.problems).toEqual(["b.jpg: Plik jest uszkodzony."]);
  });
});
