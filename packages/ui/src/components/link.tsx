import {
  type ComponentProps,
  type ComponentType,
  createContext,
  type ReactNode,
  useContext,
} from "react";

export type LinkProps = ComponentProps<"a"> & { href: string };

export type LinkComponent = ComponentType<LinkProps>;

function Anchor(props: LinkProps) {
  return <a {...props} />;
}

const LinkContext = createContext<LinkComponent>(Anchor);

export function LinkProvider({
  component,
  children,
}: {
  component: LinkComponent;
  children: ReactNode;
}) {
  return <LinkContext value={component}>{children}</LinkContext>;
}

export function useLinkComponent(): LinkComponent {
  return useContext(LinkContext);
}

export function UiLink(props: LinkProps) {
  const Link = useLinkComponent();

  return <Link {...props} />;
}
