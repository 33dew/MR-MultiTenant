import { cx } from "@multitenant/ui";
import { type DragEvent, useId, useRef, useState } from "react";
import { uploadMedia } from "./media-client";
import { fileProblem, MEDIA_ACCEPT, MEDIA_MAX_FILES, type MediaItem } from "./media-data";

export interface MediaUploaderProps {
  onUploaded: (items: MediaItem[]) => void;
  className?: string;
}

export function MediaUploader({ onUploaded, className }: MediaUploaderProps) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function upload(list: FileList | null) {
    const files = [...(list ?? [])];
    const rejected = files.map(fileProblem).filter((problem) => problem !== null);
    const accepted = files.filter((file) => fileProblem(file) === null).slice(0, MEDIA_MAX_FILES);

    if (files.length > MEDIA_MAX_FILES) {
      rejected.push(`Naraz można wysłać ${MEDIA_MAX_FILES} zdjęć; pozostałe pominięto.`);
    }

    setProblems(rejected);

    if (accepted.length === 0) {
      return;
    }

    setProgress(0);
    const result = await uploadMedia(accepted, setProgress);
    setProgress(null);

    if (inputRef.current !== null) {
      inputRef.current.value = "";
    }

    setProblems([...rejected, ...result.problems]);

    if (result.items.length > 0) {
      onUploaded(result.items);
    }
  }

  function drop(event: DragEvent<HTMLFieldSetElement>) {
    event.preventDefault();
    setDragging(false);

    if (progress === null) {
      void upload(event.dataTransfer.files);
    }
  }

  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <fieldset
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={cx(
          "m-0 flex min-w-0 flex-wrap items-center justify-between gap-3 border border-dashed px-4 py-3",
          dragging ? "border-ink bg-sunk" : "border-line-strong",
        )}
      >
        <div className="flex flex-col gap-0.5">
          <label htmlFor={inputId} className="text-xs font-semibold">
            Przeciągnij zdjęcia tutaj albo wybierz z dysku
          </label>
          <span id={hintId} className="text-xs text-ink-3">
            JPG, PNG, WebP lub AVIF, do 10 MB, maks. {MEDIA_MAX_FILES} naraz
          </span>
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={MEDIA_ACCEPT}
          disabled={progress !== null}
          aria-describedby={hintId}
          onChange={(event) => void upload(event.currentTarget.files)}
          className="max-w-full text-xs file:mr-3 file:h-7 file:cursor-pointer file:rounded-xs file:border file:border-line-strong file:bg-surface file:px-2.5 file:text-xs file:text-ink"
        />
      </fieldset>
      {progress !== null && (
        <div className="flex items-center gap-3">
          <progress
            max={1}
            value={progress}
            aria-label="Wysyłanie zdjęć"
            className="h-1.5 flex-1 appearance-none overflow-hidden rounded-xs bg-sunk [&::-moz-progress-bar]:bg-ink [&::-webkit-progress-bar]:bg-sunk [&::-webkit-progress-value]:bg-ink"
          />
          <span className="mono w-10 text-right text-xs text-ink-2" aria-hidden="true">
            {Math.round(progress * 100)}%
          </span>
        </div>
      )}
      {problems.length > 0 && (
        <ul
          role="alert"
          className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs font-semibold text-err"
        >
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
