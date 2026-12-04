import {
  Alert,
  Availability,
  Badge,
  BrandScope,
  Button,
  cx,
  Field,
  Input,
  Select,
  StoreLogo,
  type StorePreset,
  storePresetDetails,
  storePresets,
} from "@multitenant/ui";
import type { ReactNode } from "react";

import { panelTitleClassName } from "~/components/panel";
import { useHydrated } from "~/lib/use-hydrated";

import { formatRatio, MIN_CONTRAST, themeTokens } from "./theme-tokens";

const suggestions = [
  ...storePresets.map((preset) => ({
    label: storePresetDetails[preset].label,
    value: storePresetDetails[preset].accent,
  })),
  { label: "Zieleń", value: "#2f9e44" },
];

export interface ThemeValues {
  preset: StorePreset;
  accent: string;
  accentDark: string;
}

export interface ThemeEditorProps extends ThemeValues {
  storeName: string;
  errors: Record<string, string | undefined>;
  onChange: (values: Partial<ThemeValues>) => void;
  footer?: ReactNode;
  className?: string;
}

function Swatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-4.5 shrink-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]",
        className,
      )}
      style={{ backgroundColor: color }}
    />
  );
}

function ContrastBadge({ ratio }: { ratio: number }) {
  const passes = ratio >= MIN_CONTRAST;

  return (
    <Badge tone={passes ? "success" : "danger"} mark="none">
      {formatRatio(ratio)}
      <span className="sr-only">{passes ? ", wystarczający" : ", za niski"}</span>
    </Badge>
  );
}

export function ThemeEditor({
  storeName,
  preset,
  accent,
  accentDark,
  errors,
  onChange,
  footer,
  className,
}: ThemeEditorProps) {
  const hydrated = useHydrated();
  const tokens = themeTokens(accent, accentDark, preset);
  const theme = {
    preset,
    accent: tokens.rejected || accent === "" ? null : accent,
    accentDark: accentDark === "" ? null : accentDark,
  };
  const name = storeName === "" ? "Nazwa sklepu" : storeName;

  return (
    <fieldset
      className={cx("flex min-w-0 flex-col gap-3.5 border border-line bg-surface p-3.5", className)}
    >
      <legend className="sr-only">Motyw</legend>
      <h2 className={panelTitleClassName}>Motyw: jeden kolor, reszta liczona</h2>

      <Field
        label="Styl sklepu"
        hint={storePresetDetails[preset].description}
        error={errors["theme.preset"]}
      >
        {(control) => (
          <Select
            {...control}
            name="preset"
            value={preset}
            onChange={(event) => {
              const next = storePresets.find((item) => item === event.target.value);

              if (next !== undefined) {
                onChange({ preset: next });
              }
            }}
            wrapperClassName="max-w-80"
          >
            {storePresets.map((item) => (
              <option key={item} value={item}>
                {storePresetDetails[item].label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <div className="flex flex-wrap items-end gap-3.5">
        <Field label="Akcent" error={errors["theme.accent"]}>
          {(control) => (
            <span className="flex items-center gap-1.5">
              <input
                type="color"
                value={tokens.input}
                aria-label="Akcent, wybór z palety"
                onChange={(event) => onChange({ accent: event.target.value })}
                className="h-8 w-10 cursor-pointer rounded-xs border border-line-strong bg-transparent p-0"
              />
              <Input
                {...control}
                name="accent"
                value={accent}
                placeholder={storePresetDetails[preset].accent}
                onChange={(event) => onChange({ accent: event.target.value.trim() })}
                className="mono w-28!"
              />
            </span>
          )}
        </Field>
        <Field label="Wariant ciemny" optional="(opcjonalnie)" error={errors["theme.accent_dark"]}>
          {(control) => (
            <Input
              {...control}
              name="accent_dark"
              value={accentDark}
              placeholder="auto"
              onChange={(event) => onChange({ accentDark: event.target.value.trim() })}
              className="mono w-28!"
            />
          )}
        </Field>
        {hydrated && (
          <div className="flex items-center gap-1">
            <span className="text-xs text-ink-2">Wypróbuj:</span>
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion.value}
                variant="ghost"
                size="sm"
                icon
                aria-label={`${suggestion.label} ${suggestion.value}`}
                aria-pressed={accent.toLowerCase() === suggestion.value}
                onClick={() => onChange({ accent: suggestion.value })}
              >
                <Swatch color={suggestion.value} className="size-3.5" />
              </Button>
            ))}
          </div>
        )}
      </div>

      {tokens.rejected && (
        <Alert tone="warning" title="Ten kolor nie przejdzie">
          Wymagany format #rrggbb, bez odcieni fioletu. Sklep dostanie kolor stylu „
          {storePresetDetails[preset].label}”.
        </Alert>
      )}

      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Tokeny wyliczone z akcentu</caption>
        <thead>
          <tr className="border-b border-line text-xs text-ink-2">
            <th scope="col" className="h-8.5 px-3 font-semibold">
              Token
            </th>
            <th scope="col" className="px-3 font-semibold">
              Wartość
            </th>
            <th scope="col" className="px-3 font-semibold">
              Kontrast
            </th>
          </tr>
        </thead>
        <tbody className="[&_td]:h-10 [&_td]:px-3 [&_tr]:border-b [&_tr]:border-line [&_tr:last-child]:border-0">
          <tr>
            <td className="mono">--accent</td>
            <td>
              <span className="inline-flex items-center gap-2">
                <Swatch color={tokens.accent} />
                <span className="mono">{tokens.accent}</span>
              </span>
            </td>
            <td className="text-ink-2">wejście</td>
          </tr>
          <tr>
            <td className="mono">--on-accent</td>
            <td>
              <span className="inline-flex items-center gap-2">
                <Swatch color={tokens.onAccent} />
                <span className="mono">{tokens.onAccent}</span>
              </span>
            </td>
            <td>
              <ContrastBadge ratio={tokens.onAccentContrast} />{" "}
              <span className="text-ink-3">biały {formatRatio(tokens.whiteContrast)}</span>
            </td>
          </tr>
          <tr>
            <td className="mono">--accent-text</td>
            <td>
              <span className="inline-flex items-center gap-2">
                <Swatch color={tokens.accentText} />
                <span className="mono">{tokens.accentText}</span>
              </span>
            </td>
            <td>
              <ContrastBadge ratio={tokens.accentTextContrast} />{" "}
              <span className="text-ink-3">na --bg</span>
            </td>
          </tr>
          <tr>
            <td className="mono">--accent-hover</td>
            <td className="mono text-ink-3">oklch(from accent l−0,07)</td>
            <td className="text-ink-3">—</td>
          </tr>
          <tr>
            <td className="mono">--accent-soft</td>
            <td className="mono text-ink-3">color-mix 13% z --surface</td>
            <td className="text-ink-3">—</td>
          </tr>
        </tbody>
      </table>

      {tokens.whiteContrast < MIN_CONTRAST && (
        <Alert tone="info" title="Na tym kolorze biały tekst jest nieczytelny">
          Przyciski dostaną ciemny tekst, a linki przyciemniony wariant akcentu. Nic nie musisz
          ustawiać.
        </Alert>
      )}

      <div className="grid border border-line sm:grid-cols-2">
        {(["light", "dark"] as const).map((mode) => (
          <BrandScope
            key={mode}
            theme={theme}
            data-theme={mode}
            aria-label={mode === "light" ? "Podgląd w trybie jasnym" : "Podgląd w trybie ciemnym"}
            role="group"
            className="flex flex-col gap-3 bg-bg p-4 text-sm text-ink"
          >
            <span className="mono text-[0.6875rem] text-ink-3">
              {mode === "light" ? "PODGLĄD · JASNY" : "PODGLĄD · CIEMNY"}
            </span>
            <StoreLogo name={name} preset={preset} />
            <p className="heading text-h4">Nowości z drukarki</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 items-center rounded-sm bg-accent px-4 font-semibold text-on-accent preset-zabawki:rounded-full preset-zabawki:border-2 preset-zabawki:border-ink">
                Dodaj do koszyka
              </span>
              <span className="link text-accent-text">Na zamówienie</span>
            </div>
            <Availability status="order">Na zamówienie · 3 dni</Availability>
            {mode === "light" ? (
              <span className="bg-accent-soft px-2.5 py-2 font-semibold text-accent-text">
                Miękki wariant z tekstem akcentu
              </span>
            ) : (
              <span className="text-xs text-ink-3">
                {accentDark === ""
                  ? `Bez wariantu ciemnego akcent jest rozjaśniany: ${tokens.darkAccent}.`
                  : `Wariant ciemny: ${tokens.darkAccent}.`}
              </span>
            )}
          </BrandScope>
        ))}
      </div>
      {footer}
    </fieldset>
  );
}
