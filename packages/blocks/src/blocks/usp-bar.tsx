import { cx } from "@multitenant/ui";

import type { BlockData, UspBarProps } from "../types";
import { present } from "./shared";

export function UspBar({ items, data }: UspBarProps & { data: BlockData }) {
  const visible = (items ?? []).filter((item) => present(item.title));

  if (visible.length === 0) {
    return null;
  }

  return (
    <div className="shell mt-12 md:mt-14">
      <dl
        className={cx(
          "m-0 grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]",
          data.preset === "zabawki"
            ? "gap-3"
            : "border-t border-ink preset-auto:border-t-2",
        )}
      >
        {visible.map((item) => (
          <div
            key={item.title}
            className={cx(
              "flex flex-col gap-1.5",
              data.preset === "zabawki"
                ? "rounded-md border-2 border-ink bg-surface p-5"
                : "border-line py-3.5 not-first:border-t sm:px-4 sm:first:pl-0 sm:not-first:border-t-0 sm:not-first:border-l",
            )}
          >
            <dt className="text-[0.9375rem] font-semibold">{item.title}</dt>
            {present(item.text) && <dd className="m-0 text-sm text-ink-2">{item.text}</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}
