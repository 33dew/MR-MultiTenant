import { Button } from "@multitenant/ui";

export function Topbar() {
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-hairline border-b bg-canvas px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="text-caption text-ink-mute">Sklep</span>
        <span className="inline-flex h-8 items-center rounded-full border border-hairline bg-canvas-soft px-3.5 text-body-sm text-ink">
          Wszystkie sklepy
        </span>
      </div>
      <Button variant="ghost" size="sm" disabled>
        Wyloguj
      </Button>
    </header>
  );
}
