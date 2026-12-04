import type { StorePreset } from "./store-preset";

export function wordmarkParts(name: string, preset: StorePreset): [string, string, string] {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length < 2 || preset === "zabawki") {
    return [preset === "zabawki" ? name.trim().toLocaleLowerCase("pl") : name.trim(), "", ""];
  }

  const head = words.slice(0, -1);
  const tail = words.at(-1) ?? "";

  if (preset === "auto") {
    return [head.join(" "), "/", tail];
  }

  return [head.join("").toLocaleLowerCase("pl"), "", tail.toLocaleLowerCase("pl")];
}
