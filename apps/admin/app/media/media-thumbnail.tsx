import { cx } from "@multitenant/ui";

import { MEDIA_STATUS_LABELS, type MediaItem, thumbnailUrl } from "./media-data";

export function MediaThumbnail({
  item,
  className,
}: {
  item: Pick<MediaItem, "url" | "variants" | "status">;
  className?: string;
}) {
  const src = thumbnailUrl(item);

  if (src === null) {
    return (
      <span
        className={cx(
          "flex size-full items-center justify-center p-2 text-center text-xs",
          item.status === "failed" ? "text-err" : "text-ink-3",
          className,
        )}
      >
        {MEDIA_STATUS_LABELS[item.status]}
      </span>
    );
  }

  return (
    <img src={src} alt="" loading="lazy" className={cx("size-full object-cover", className)} />
  );
}
