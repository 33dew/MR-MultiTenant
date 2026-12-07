import { describe, expect, it } from "vitest";

import { addRow, initialRows, removeRow, zipRows } from "./editable-rows";

describe("zipRows", () => {
  it("pairs values and pads the shorter list", () => {
    expect(zipRows(["a", "b"], ["1"])).toEqual([
      ["a", "1"],
      ["b", ""],
    ]);
  });
});

describe("initialRows", () => {
  it("keeps filled rows and adds one blank row for a new entry", () => {
    expect(
      initialRows(
        [
          ["Materiał", "PLA"],
          [" ", ""],
        ],
        30,
      ),
    ).toEqual({
      rows: [
        { key: "row-0", first: "Materiał", second: "PLA" },
        { key: "row-1", first: "", second: "" },
      ],
      next: 2,
    });
  });

  it("adds no blank row at the limit", () => {
    expect(initialRows([["a", "1"]], 1).rows).toHaveLength(1);
  });
});

describe("removeRow", () => {
  it("removes by key and never leaves the editor empty", () => {
    const state = initialRows([], 5);
    const removed = removeRow(state, "row-0");

    expect(removed.rows).toEqual([{ key: "row-1", first: "", second: "" }]);
    expect(addRow(removed).rows.map((row) => row.key)).toEqual(["row-1", "row-2"]);
  });
});
