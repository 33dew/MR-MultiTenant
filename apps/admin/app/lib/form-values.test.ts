import { describe, expect, it } from "vitest";

import { formDefaults, formValues } from "./form-values";

describe("formValues", () => {
  it("keeps repeated fields and drops files, passwords and the intent", () => {
    const form = new FormData();
    form.append("domain_host", "a.example.com");
    form.append("domain_host", "b.example.com");
    form.append("password", "secret");
    form.append("intent", "save");
    form.append("image", new File(["x"], "x.png"));

    expect(formValues(form)).toEqual({ domain_host: ["a.example.com", "b.example.com"] });
  });
});

describe("formDefaults", () => {
  it("uses the record before anything was submitted", () => {
    const defaults = formDefaults(undefined);

    expect(defaults.submitted).toBe(false);
    expect(defaults.text("name", "Zabawki")).toBe("Zabawki");
    expect(defaults.text("position", 3)).toBe("3");
    expect(defaults.text("description", null)).toBe("");
    expect(defaults.all("category_ids", ["1"])).toEqual(["1"]);
    expect(defaults.checked("is_active", true)).toBe(true);
  });

  it("uses the submitted values after a failed submission", () => {
    const defaults = formDefaults({ name: ["Nowa nazwa"], category_ids: ["4", "5"] });

    expect(defaults.text("name", "Zabawki")).toBe("Nowa nazwa");
    expect(defaults.text("slug", "zabawki")).toBe("");
    expect(defaults.all("category_ids", ["1"])).toEqual(["4", "5"]);
    expect(defaults.checked("is_active", true)).toBe(false);
  });
});
