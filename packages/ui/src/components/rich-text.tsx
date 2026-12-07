import type { ComponentProps } from "react";

import { cx } from "../cx";

export interface RichTextProps
  extends Omit<ComponentProps<"div">, "children" | "dangerouslySetInnerHTML"> {
  html: string;
  as?: "div" | "article";
}

export function RichText({ html, as: Element = "div", className, ...props }: RichTextProps) {
  return (
    <Element
      {...props}
      className={cx("rich-text", className)}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: only HTML rendered by the API from Markdown with raw HTML escaped and unsafe links removed
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
