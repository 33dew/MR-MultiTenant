import { type MouseEvent, useState } from "react";

import type { MediaItem } from "./media-data";

export interface FocalPoint {
  x: number;
  y: number;
}

export function focalPointAt(
  event: Pick<MouseEvent<HTMLElement>, "clientX" | "clientY">,
  box: Pick<DOMRect, "left" | "top" | "width" | "height">,
): FocalPoint {
  const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

  return {
    x: clamp(((event.clientX - box.left) / box.width) * 100),
    y: clamp(((event.clientY - box.top) / box.height) * 100),
  };
}

export function FocalPointEditor({ item }: { item: MediaItem }) {
  const [point, setPoint] = useState<FocalPoint | null>(item.focal_point);

  return (
    <div className="flex flex-col gap-2">
      {item.url !== null && (
        <div className="relative self-start border border-line bg-sunk">
          <button
            type="button"
            aria-label="Ustaw punkt centralny w klikniętym miejscu"
            onClick={(event) =>
              setPoint(focalPointAt(event, event.currentTarget.getBoundingClientRect()))
            }
            className="block cursor-crosshair p-0"
          >
            <img
              src={item.url}
              alt={item.alt}
              width={item.width ?? undefined}
              height={item.height ?? undefined}
              className="block h-auto max-h-80 w-auto max-w-full"
            />
          </button>
          {point !== null && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-ink/60 outline-1 outline-ink"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
            />
          )}
        </div>
      )}
      <fieldset className="flex flex-wrap items-end gap-2">
        <legend className="mb-1 text-xs font-semibold">
          Punkt centralny <span className="font-normal text-ink-3">przy przycinaniu, w %</span>
        </legend>
        <label className="flex flex-col gap-1 text-xs">
          Poziomo
          <input
            type="number"
            name="focal_x"
            min={0}
            max={100}
            value={point?.x ?? ""}
            onChange={(event) =>
              setPoint((current) =>
                event.target.value === ""
                  ? null
                  : { x: Number(event.target.value), y: current?.y ?? 50 },
              )
            }
            className="h-(--control-h) w-20 rounded-xs border border-line-strong bg-surface px-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          Pionowo
          <input
            type="number"
            name="focal_y"
            min={0}
            max={100}
            value={point?.y ?? ""}
            onChange={(event) =>
              setPoint((current) =>
                event.target.value === ""
                  ? null
                  : { x: current?.x ?? 50, y: Number(event.target.value) },
              )
            }
            className="h-(--control-h) w-20 rounded-xs border border-line-strong bg-surface px-2"
          />
        </label>
        {point !== null && (
          <button
            type="button"
            onClick={() => setPoint(null)}
            className="h-(--control-h) cursor-pointer px-2 text-xs text-ink-2 underline"
          >
            Wyczyść
          </button>
        )}
      </fieldset>
    </div>
  );
}
