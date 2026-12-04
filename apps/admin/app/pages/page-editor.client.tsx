import "@puckeditor/core/puck.css";

import type { BlockData, BlockProps, PageDocument } from "@multitenant/blocks";
import { type StoreTheme, storeThemeAttributes } from "@multitenant/ui";
import { type Config, type Data, Puck } from "@puckeditor/core";
import { createContext, type ReactNode, useContext, useEffect, useMemo } from "react";

import { editorDictionary } from "./editor-dictionary";

export interface PageEditorProps {
  config: Config<BlockProps>;
  initial: PageDocument;
  metadata: BlockData;
  theme: StoreTheme;
  title: string;
  onChange: (data: Data) => void;
}

const viewports = [
  { width: 390, height: "auto" as const, label: "Telefon", icon: "Smartphone" as const },
  { width: 820, height: "auto" as const, label: "Tablet", icon: "Tablet" as const },
  { width: 1440, height: "auto" as const, label: "Komputer", icon: "Monitor" as const },
];

const PreviewTheme = createContext<StoreTheme>({});

function PreviewFrame({ children, document }: { children: ReactNode; document?: Document }) {
  const theme = useContext(PreviewTheme);

  useEffect(() => {
    if (document === undefined) {
      return;
    }

    const root = document.documentElement;
    const attributes = storeThemeAttributes(theme);

    root.setAttribute("lang", "pl");
    root.setAttribute("data-theme", "light");
    root.setAttribute("data-brand", attributes["data-brand"]);
    root.setAttribute("data-preset", attributes["data-preset"]);

    for (const [name, value] of Object.entries(attributes.style)) {
      root.style.setProperty(name, String(value));
    }

    document.body.classList.add("bg-bg", "text-ink", "antialiased");
  }, [document, theme]);

  return <>{children}</>;
}

const overrides = { iframe: PreviewFrame, headerActions: () => <></> };

export default function PageEditor({
  config,
  initial,
  metadata,
  theme,
  title,
  onChange,
}: PageEditorProps) {
  const data = useMemo(() => ({ ...metadata }), [metadata]);

  return (
    <PreviewTheme.Provider value={theme}>
      <Puck
        config={config}
        data={initial}
        metadata={data}
        onChange={onChange}
        overrides={overrides}
        dictionary={editorDictionary}
        viewports={viewports}
        headerTitle={title}
        height="100%"
      />
    </PreviewTheme.Provider>
  );
}
