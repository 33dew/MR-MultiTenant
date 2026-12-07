import { cx } from "@multitenant/ui";

import { focalPosition, mediaSrcSet } from "../media";
import type { BlockMedia } from "../types";

export interface BlockImageProps {
  media: BlockMedia;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

export function BlockImage({ media, alt, sizes, priority = false, className }: BlockImageProps) {
  return (
    <img
      src={media.url}
      srcSet={mediaSrcSet(media)}
      sizes={sizes}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding={priority ? "sync" : "async"}
      style={{ objectPosition: focalPosition(media) }}
      className={cx("block size-full object-cover", className)}
    />
  );
}
