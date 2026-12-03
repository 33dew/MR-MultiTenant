const steps = ["", "pl-5", "pl-10", "pl-15", "pl-20"] as const;

export function indentClassName(depth: number): string {
  return steps[Math.min(Math.max(depth, 0), steps.length - 1)] ?? "";
}
