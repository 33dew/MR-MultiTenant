export function ErrorStack({ stack }: { stack: string }) {
  return (
    <pre className="mono w-full overflow-x-auto rounded-sm border border-line bg-sunk p-4 text-xs text-ink-2">
      <code>{stack}</code>
    </pre>
  );
}
