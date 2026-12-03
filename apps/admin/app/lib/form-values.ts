export type FormValues = Record<string, string[]>;

const SECRET_FIELDS = new Set(["password", "intent", "confirmed"]);

export function formValues(form: FormData): FormValues {
  const values: FormValues = {};

  for (const [name, value] of form.entries()) {
    if (typeof value === "string" && !SECRET_FIELDS.has(name)) {
      values[name] = [...(values[name] ?? []), value];
    }
  }

  return values;
}

export interface FormDefaults {
  submitted: boolean;
  text: (name: string, fallback: string | number | null | undefined) => string;
  all: (name: string, fallback: readonly string[]) => string[];
  checked: (name: string, fallback: boolean) => boolean;
}

export function formDefaults(values: FormValues | undefined): FormDefaults {
  return {
    submitted: values !== undefined,
    text: (name, fallback) =>
      values === undefined ? String(fallback ?? "") : (values[name]?.[0] ?? ""),
    all: (name, fallback) => (values === undefined ? [...fallback] : (values[name] ?? [])),
    checked: (name, fallback) => (values === undefined ? fallback : values[name] !== undefined),
  };
}
