export interface PageMeta {
  title: string;
  description?: string | null;
  noindex?: boolean;
}

export function pageMeta(storeName: string | undefined, { title, description, noindex }: PageMeta) {
  const descriptors: Array<{ title: string } | { name: string; content: string }> = [
    { title: storeName === undefined || storeName === title ? title : `${title} · ${storeName}` },
  ];

  if (description !== undefined && description !== null && description !== "") {
    descriptors.push({ name: "description", content: description });
  }

  if (noindex === true) {
    descriptors.push({ name: "robots", content: "noindex" });
  }

  return descriptors;
}
