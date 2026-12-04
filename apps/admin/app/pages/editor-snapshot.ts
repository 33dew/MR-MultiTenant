import type { EditorIntent, EditorResult } from "./editor-request";
import { defaultPageTitle } from "./page-status";

export interface EditorSnapshot {
  version: number;
  title: string;
}

export interface SubmittedEdit {
  intent: EditorIntent;
  title: string;
}

export function loadedSnapshot(
  page: { version: number; title: string } | null,
  slug: string,
): EditorSnapshot {
  return { version: page?.version ?? 0, title: page?.title ?? defaultPageTitle(slug) };
}

export function confirmedSnapshot(
  snapshot: EditorSnapshot,
  submitted: SubmittedEdit | null,
  result: EditorResult,
): EditorSnapshot {
  if (!result.ok || submitted === null || submitted.intent !== result.intent) {
    return snapshot;
  }

  if (result.intent === "unpublish") {
    return snapshot;
  }

  return { version: result.version, title: submitted.title };
}
