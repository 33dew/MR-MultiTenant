import { describe, expect, it } from "vitest";

import { tooManyAttemptsMessage } from "./throttle";

describe("tooManyAttemptsMessage", () => {
  it.each([
    [42, "Zbyt wiele prób. Spróbuj ponownie za 42 s."],
    [60, "Zbyt wiele prób. Spróbuj ponownie za 1 min."],
    [61, "Zbyt wiele prób. Spróbuj ponownie za 2 min."],
    [null, "Zbyt wiele prób. Spróbuj ponownie za chwilę."],
    [0, "Zbyt wiele prób. Spróbuj ponownie za chwilę."],
  ])("describes a wait of %j seconds", (seconds, message) => {
    expect(tooManyAttemptsMessage(seconds)).toBe(message);
  });
});
