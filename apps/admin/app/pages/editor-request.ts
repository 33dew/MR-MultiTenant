import { blockTypes, normalizePage, type PageDocument } from "@multitenant/blocks";

export const editorIntents = ["save", "publish", "unpublish"] as const;

export type EditorIntent = (typeof editorIntents)[number];

export const TITLE_MAX_LENGTH = 255;

export interface EditorRequest {
  intent: EditorIntent;
  title: string;
  version: number;
  dirty: boolean;
  data: PageDocument;
}

export type EditorResult =
  | { ok: true; intent: EditorIntent; version: number }
  | {
      ok: false;
      intent: EditorIntent | null;
      reason: "page_changed" | "invalid";
      message: string;
      errors: Record<string, string>;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntent(value: unknown): value is EditorIntent {
  return editorIntents.some((intent) => intent === value);
}

function isPageDocument(value: unknown): boolean {
  if (!isRecord(value) || !Array.isArray(value.content)) {
    return false;
  }

  if (value.root !== undefined && !(isRecord(value.root) && isRecord(value.root.props ?? {}))) {
    return false;
  }

  const ids = new Set<string>();

  return value.content.every((block: unknown) => {
    if (
      !isRecord(block) ||
      !blockTypes.some((type) => type === block.type) ||
      !isRecord(block.props)
    ) {
      return false;
    }

    const { id } = block.props;

    if (typeof id !== "string" || id === "" || ids.has(id)) {
      return false;
    }

    ids.add(id);

    return true;
  });
}

export function parseEditorRequest(body: unknown): EditorRequest | null {
  if (!isRecord(body) || !isIntent(body.intent) || !isPageDocument(body.data)) {
    return null;
  }

  const { version } = body;

  if (typeof version !== "number" || !Number.isInteger(version) || version < 0) {
    return null;
  }

  return {
    intent: body.intent,
    title: typeof body.title === "string" ? body.title.trim() : "",
    version,
    dirty: body.dirty === true,
    data: normalizePage(body.data),
  };
}

export function titleError(title: string): string | null {
  if (title === "") {
    return "Podaj tytuł strony.";
  }

  return title.length > TITLE_MAX_LENGTH
    ? `Tytuł może mieć najwyżej ${TITLE_MAX_LENGTH} znaków.`
    : null;
}
