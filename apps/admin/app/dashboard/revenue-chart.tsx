import { formatMoney, minorUnitDigits } from "@multitenant/ui";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

import {
  type Currency,
  type DailyPoint,
  formatAxisMoney,
  formatDay,
  labelEvery,
  niceTicks,
} from "./dashboard-data";

const HEIGHT = 240;
const MARGIN = { top: 12, right: 8, bottom: 28, left: 72 };
const MAX_BAR = 24;
const RADIUS = 4;
const FALLBACK_WIDTH = 720;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);

  useEffect(() => {
    const element = ref.current;

    if (element === null) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

function columnPath(x: number, y: number, width: number, height: number): string {
  if (height <= 0) {
    return "";
  }

  const r = Math.min(RADIUS, width / 2, height);

  return [
    `M${x},${y + height}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + width - r}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `V${y + height}`,
    "Z",
  ].join(" ");
}

export interface RevenueChartProps {
  points: readonly DailyPoint[];
  currency: Currency;
  locale: string;
}

export function RevenueChart({ points, currency, locale }: RevenueChartProps) {
  const [containerRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const divisor = 10 ** minorUnitDigits(currency);
  const ticks = niceTicks(Math.max(0, ...points.map((point) => point.amount / divisor)));
  const top = ticks.at(-1) ?? 0;
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const slot = points.length === 0 ? plotWidth : plotWidth / points.length;
  const barWidth = Math.max(1, Math.min(MAX_BAR, slot - 2));
  const every = labelEvery(points.length);
  const y = (major: number) =>
    MARGIN.top + plotHeight - (top === 0 ? 0 : (major / top) * plotHeight);
  const money = (amount: number) => formatMoney({ amount, currency }, locale);
  const activePoint = active === null ? undefined : points[active];

  const pick = (event: PointerEvent<SVGRectElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - bounds.left) / bounds.width) * points.length);

    setActive(Math.min(points.length - 1, Math.max(0, index)));
  };

  const valueText = (index: number): string => {
    const point = points[index];

    return point === undefined
      ? "Brak danych"
      : `${formatDay(point.date, locale, true)}: ${money(point.amount)}, zamówień: ${point.orders}`;
  };

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    const move = moves[event.key];

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : points.length - 1);
    } else if (move !== undefined) {
      event.preventDefault();
      setActive((current) =>
        Math.min(
          points.length - 1,
          Math.max(0, (current ?? (move > 0 ? -1 : points.length)) + move),
        ),
      );
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Przychód dzienny"
        aria-valuemin={1}
        aria-valuemax={Math.max(1, points.length)}
        aria-valuenow={(active ?? points.length - 1) + 1}
        aria-valuetext={valueText(active ?? points.length - 1)}
        onKeyDown={step}
        onBlur={() => setActive(null)}
        className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <svg width={width} height={HEIGHT} aria-hidden="true" className="block">
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-hairline"
                strokeWidth={1}
              />
              <text
                x={MARGIN.left - 8}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-ink-mute text-caption tabular-nums"
              >
                {formatAxisMoney(tick, currency, locale, ticks[1] ?? 1)}
              </text>
            </g>
          ))}
          {points.map((point, index) => {
            const x = MARGIN.left + index * slot + (slot - barWidth) / 2;
            const barTop = y(point.amount / divisor);

            return (
              <g key={point.date}>
                <path
                  d={columnPath(x, barTop, barWidth, MARGIN.top + plotHeight - barTop)}
                  className="fill-chart-series transition-opacity"
                  opacity={active === null || active === index ? 1 : 0.45}
                />
                {index % every === 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={HEIGHT - 8}
                    textAnchor="middle"
                    className="fill-ink-mute text-caption"
                  >
                    {formatDay(point.date, locale)}
                  </text>
                )}
              </g>
            );
          })}
          {activePoint !== undefined && active !== null && (
            <line
              x1={MARGIN.left + active * slot + slot / 2}
              x2={MARGIN.left + active * slot + slot / 2}
              y1={MARGIN.top}
              y2={MARGIN.top + plotHeight}
              className="stroke-hairline-strong"
              strokeWidth={1}
              pointerEvents="none"
            />
          )}
          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            onPointerMove={pick}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
      </div>
      {activePoint !== undefined && active !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 z-10 flex min-w-36 flex-col gap-0.5 rounded-md border border-hairline bg-surface-raised px-3 py-2 shadow-floating"
          style={{
            left: Math.min(
              Math.max(0, MARGIN.left + active * slot + slot / 2 - 72),
              Math.max(0, width - 160),
            ),
          }}
        >
          <span className="text-body-sm font-semibold text-ink">{money(activePoint.amount)}</span>
          <span className="flex items-center gap-1.5 text-caption text-ink-mute">
            <span aria-hidden="true" className="h-0.5 w-3 rounded-full bg-chart-series" />
            {formatDay(activePoint.date, locale, true)} · zamówień: {activePoint.orders}
          </span>
        </div>
      )}
    </div>
  );
}
