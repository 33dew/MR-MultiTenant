import { describe, expect, it } from "vitest";

import { createSealer } from "./seal";

describe("createSealer", () => {
  const sealer = createSealer("test-secret", "test");
  const token = "3|E8aZIInnQVonpRtgVGfj8N5bo0DuEwmhbQFamQ4s7ae85f0c";

  it("round-trips a value without exposing it", () => {
    const sealed = sealer.seal(token);

    expect(sealed).not.toContain("E8aZ");
    expect(sealer.open(sealed)).toBe(token);
  });

  it("uses a fresh nonce every time", () => {
    expect(sealer.seal(token)).not.toBe(sealer.seal(token));
  });

  it("rejects a tampered value", () => {
    const sealed = sealer.seal(token);
    const tampered = `${sealed.slice(0, -2)}${sealed.endsWith("AA") ? "BB" : "AA"}`;

    expect(sealer.open(tampered)).toBeNull();
  });

  it("rejects a value sealed with another secret", () => {
    expect(createSealer("other-secret", "test").open(sealer.seal(token))).toBeNull();
  });

  it("rejects garbage", () => {
    expect(sealer.open("")).toBeNull();
    expect(sealer.open("not-base64!")).toBeNull();
  });

  it("derives a separate key for each purpose", () => {
    expect(createSealer("test-secret", "other").open(sealer.seal(token))).toBeNull();
  });

  it("binds a value to its context", () => {
    const sealed = sealer.seal(token, "sklep-a.example");

    expect(sealer.open(sealed, "sklep-a.example")).toBe(token);
    expect(sealer.open(sealed, "sklep-b.example")).toBeNull();
    expect(sealer.open(sealed)).toBeNull();
  });
});
