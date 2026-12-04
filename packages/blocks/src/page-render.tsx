import { Render } from "@puckeditor/core/rsc";

import { blockConfig } from "./config";
import type { BlockData, PageDocument } from "./types";

export function PageRender({ page, data }: { page: PageDocument; data: BlockData }) {
  return <Render config={blockConfig} data={page} metadata={{ ...data }} />;
}
