export interface EditableRow {
  key: string;
  first: string;
  second: string;
}

export interface EditableRows {
  rows: EditableRow[];
  next: number;
}

export function zipRows(
  firsts: readonly string[],
  seconds: readonly string[],
): Array<[string, string]> {
  return Array.from({ length: Math.max(firsts.length, seconds.length) }, (_, index) => [
    firsts[index] ?? "",
    seconds[index] ?? "",
  ]);
}

export function initialRows(
  values: ReadonlyArray<readonly [string, string]>,
  max: number,
): EditableRows {
  const filled = values
    .filter(([first, second]) => first.trim() !== "" || second.trim() !== "")
    .map(([first, second], index) => ({ key: `row-${index}`, first, second }));

  return filled.length >= max
    ? { rows: filled, next: filled.length }
    : addRow({ rows: filled, next: filled.length });
}

export function addRow(state: EditableRows): EditableRows {
  return {
    rows: [...state.rows, { key: `row-${state.next}`, first: "", second: "" }],
    next: state.next + 1,
  };
}

export function removeRow(state: EditableRows, key: string): EditableRows {
  const rows = state.rows.filter((row) => row.key !== key);

  return rows.length === 0 ? addRow({ rows, next: state.next }) : { rows, next: state.next };
}
