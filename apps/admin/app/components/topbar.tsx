import { Button } from "@multitenant/ui";
import { Form } from "react-router";

import { StoreSwitcher, type StoreSwitcherProps } from "./store-switcher";

export interface TopbarProps extends StoreSwitcherProps {
  user: { name: string; email: string } | null;
}

export function Topbar({ user, ...switcher }: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-hairline border-b bg-canvas px-4 sm:px-6">
      <StoreSwitcher {...switcher} />
      <div className="flex min-w-0 items-center gap-3">
        {user !== null && (
          <span className="hidden truncate text-body-sm text-ink-mute sm:inline" title={user.email}>
            {user.name === "" ? user.email : user.name}
          </span>
        )}
        <Form method="post" action="/logout">
          <Button type="submit" variant="ghost" size="sm">
            Wyloguj
          </Button>
        </Form>
      </div>
    </header>
  );
}
