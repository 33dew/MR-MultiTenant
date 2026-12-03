import { describe, expect, it } from "vitest";

import { createSealer } from "./seal.server";

describe("createSealer", () => {
  const sealer = createSealer("test-secret");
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
    expect(createSealer("other-secret").open(sealer.seal(token))).toBeNull();
  });

  it("rejects garbage", () => {
    expect(sealer.open("")).toBeNull();
    expect(sealer.open("not-base64!")).toBeNull();
  });
});
