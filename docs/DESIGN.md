# Design system

Visual language for the storefronts and the admin panel. The direction is "a workshop, not a template": the interface speaks the language of the printer (layers, dimensions, print time). Lines instead of shadows, data in a monospace face, one accent per store, everything else shared.

## Where things live

| What | Where |
|---|---|
| Tokens (`@theme`, CSS variables, presets, density, base layer, variants) | `packages/ui/src/theme.css` |
| React components and icons | `packages/ui/src/components/*` |
| Store theme (`StoreTheme`, `storeThemeStyle`, `storeThemeAttributes`) | `packages/ui/src/store-theme.ts` |
| Presets (`storePresets`, `storePresetDetails`, `storePreset`) | `packages/ui/src/store-preset.ts` |
| Contrast, colour maths and the violet guard | `packages/ui/src/color.ts` |
| Wordmark split per preset | `packages/ui/src/wordmark.ts` |
| Logo URL guard | `packages/ui/src/logo-url.ts` |
| Money formatting (`formatMoney`) | `packages/ui/src/money.ts` |
| Order status labels, tones and marks | `packages/ui/src/order-status.ts` |
| Pagination items | `packages/ui/src/pagination.ts` |
| Fixed neutrals shared by CSS and TypeScript | `packages/ui/src/palette.ts` |
| Page builder blocks (Puck config and components) | `packages/blocks` |

Both apps load the tokens with two lines in `app/app.css`:

```css
@import "tailwindcss";
@import "@multitenant/ui/theme.css";
```

`@multitenant/ui` is a private pnpm workspace package that ships source (`exports` points at `.ts` and `.css`), so Vite compiles it as part of each app. `theme.css` declares `@source "./"`, so Tailwind scans the package components for class names without extra configuration. A Tailwind 4 preset in JavaScript no longer exists; CSS-first `@theme` is the supported way, and one package holds the tokens and the components that depend on them.

## Type

Two families, both self-hosted through Fontsource and bundled by Vite. Nothing is loaded from Google Fonts at runtime.

| Family | Package | Use |
|---|---|---|
| Archivo (variable, `wght` 100–900, `wdth` 62–125) | `@fontsource-variable/archivo/wdth.css` | Everything: headings, body, UI |
| IBM Plex Mono 400 / 500 / 600 | `@fontsource/ibm-plex-mono` | Data: SKU, dimensions, print time, order numbers, counters, eyebrows |

One family in three widths. A store changes only the heading stretch, weight, case and tracking; the body stays the same everywhere.

| Token (Tailwind) | Size | Line height | Use |
|---|---|---|---|
| `text-d1` | 84px | 1.02 | Storefront hero |
| `text-d2` | 60px | 1.02 | Page title (category, cart) |
| `text-h1` | 44px | 1.02 | Section opener, account, checkout |
| `text-h2` | 32px | 1.05 | Section heading |
| `text-h3` | 24px | 1.1 | Block heading, empty state |
| `text-h4` | 20px | 1.15 | Small heading, card title |
| `text-lg` | 18px | 1.5 | Lead paragraph |
| `text-base` | 16px | 1.5 | Storefront body |
| `text-sm` | 14px | 1.5 | Secondary text |
| `text-xs` | 12px | 1.45 | Captions, table headers, mono data |

Utilities:

- `heading` applies the store's heading style: `font-stretch: var(--h-stretch)`, `font-weight: var(--h-weight)`, `text-transform: var(--h-case)`, `letter-spacing: var(--h-track)` and balanced wrapping. Every heading uses it, so a store changes its character without touching markup.
- `eyebrow` is the monospace, uppercase, 12px label above a heading (combine with `text-ink-3`).
- `mono` switches to IBM Plex Mono with neutral tracking.
- `price` is weight 650 with tabular figures. Every price, total and quantity a user compares uses tabular figures.
- `link` is the default underline (offset 3px, 1px thick) for links in running text.

## Colour

Warm filament grey instead of template white, a graphite ink and one accent per store. Every token has a light and a dark value in one `light-dark()`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#f4f4f2` | `#111112` | Page background |
| `surface` | `#ffffff` | `#19191b` | Inputs, panels, summary boxes |
| `sunk` | `#eaeae6` | `#0b0b0c` | Bands, skeletons, hover fill |
| `ink` | `#18181a` | `#ededea` | Text, focus ring, checkboxes, strong rules |
| `ink-2` | `#4f4f55` (7.6:1) | `#b3b3b8` (9.4:1) | Secondary text |
| `ink-3` | `#66666d` (5.2:1) | `#8e8e95` (5.7:1) | Captions, eyebrows, counters |
| `line` | `#dddcd6` | `#2b2b2e` | 1px dividers and borders |
| `line-strong` | `#b5b4ad` | `#4a4a50` | Input and secondary button borders |
| `ok` | `#166534` | `#5bd28a` | In stock, completed |
| `warn` | `#875400` | `#f5c451` | Low stock, needs attention |
| `err` | `#b42318` | `#ff8a7a` | Errors, destructive actions |
| `info` | `#1e5a9e` | `#8ab8f0` | Paid, informational messages |

`on-ok` and `on-err` are the text colours on a filled `ok` or `err` surface. `chart-series` stays the admin chart colour (`#c2410c` / `#e8692a`); a store accent never repaints admin data.

### Store accent

| Token | Definition |
|---|---|
| `accent` | The store colour (fill of the primary button, cart counter, active category underline) |
| `on-accent` | White or a dark tone, whichever contrasts more; the fill is nudged until the pair reaches 4.5:1 |
| `accent-text` | The accent adjusted until it reaches 4.5:1 as text on `bg` and on `accent-soft` |
| `accent-hover` | `oklch(from accent calc(l - 0.07) c h)` in light mode, `calc(l + 0.06)` in dark mode, computed in CSS |
| `accent-soft` | `color-mix(in oklch, accent 13%, surface)`, computed in CSS |

The focus outline is always `ink`, never the accent: a yellow or light blue outline disappears on a light background. Checkboxes and radios are `ink` too.

Violet and lavender are excluded. `storeThemeStyle` rejects hues 236–320° with real saturation, the API does the same with a `422`.

## Store presets

A preset is the character of a store: radii, heading style and default accent. It is chosen per store (`stores.theme.preset`), and the store accent from the API overrides the preset colour. The same component code and routes serve every store; the differences are data, not branches.

| | `druk` (default) | `auto` | `zabawki` |
|---|---|---|---|
| Default accent | `#c2410c` / `#f2703a` nozzle orange | `#0f5fa8` / `#5fa6ec` indicator blue | `#ffc21a` brick yellow, ink text |
| Headings | narrow, heavy: `wdth` 82, 780, sentence case, -0.025em | wide, uppercase: `wdth` 125, 720, 0.01em | wide, very heavy, lower case: `wdth` 112, 860, -0.035em |
| Radii (`xs`/`sm`/`md`/`lg`) | 2 / 3 / 4 / 6px | 0 / 2 / 2 / 3px | 6 / 10 / 14 / 22px |
| Borders | 1px `line` | 1px `line` | 2px `ink`, pill buttons |
| Product photo | 4:5 | 1:1 | 1:1, tinted placeholder |
| Home | category index 01–04 and a new-arrivals shelf | "where in the car" with a car diagram | by age and kind of play, big blocks |
| Tone | factual, about material and time | about mounting and fit | about play, warnings stated plainly |

How it is applied:

1. `theme.css` declares the presets as `[data-preset="druk|auto|zabawki"]` blocks that set `--brand-accent*`, `--r-*`, `--h-*` and the placeholder tints. `:root` holds the `druk` defaults.
2. `storeThemeAttributes(theme)` returns `data-brand`, `data-preset` (unknown or missing values fall back to `druk`) and the inline style from `storeThemeStyle(theme)`. The storefront spreads them on `<html>`, `BrandScope` on any subtree (e.g. a store preview in the admin).
3. The derived accent tokens are redeclared on every `[data-brand]` and `[data-preset]` element, because a custom property that references another one is resolved where it is declared. A nested scope therefore never keeps its parent's colours.
4. Structural differences that tokens cannot express use the custom variants `preset-druk:`, `preset-auto:` and `preset-zabawki:` (one level of nesting is supported, like the `dark:` variant). Example: `preset-zabawki:rounded-full preset-zabawki:border-2 preset-zabawki:border-ink` on buttons.

```ts
interface StoreTheme {
  preset?: string | null;
  accent?: string | null;
  accentDark?: string | null;
}
```

`storeThemeStyle` validates its input at runtime: only `#rgb` / `#rrggbb` strings are accepted, so malformed JSON or a value that tries to inject CSS is ignored and the preset colour stays. From one accent it derives the dark-mode accent (lightened until 6:1 on the dark background, unless a valid `accentDark` is given), `on-accent` and `accent-text` for both modes. Hover and soft fills are left to CSS.

## Admin density

The admin is denser than the shop. `data-ui="admin"` on the admin root switches to the admin variant: body text 13px with 1.45 line height, radii 3 / 4 / 6px, 32px controls (`--control-h`, `--control-px`, `--control-text`), 12px labels, 16px checkboxes and 32px pagination. The accent becomes `ink` (filled primary buttons are graphite, a store colour never paints admin chrome) and `accent-text` stays nozzle orange for links and highlights. Components react to it through the tokens and the `admin:` variant, so one component serves both densities.

## Spacing and layout

- Tailwind's 4px step: 4, 8, 12, 16, 24 (grid gutter), 40, 64 (page margin), 120 (between storefront sections, 96 in the niche stores).
- Grid: 12 columns, 24px gutter, 64px margin at 1440px (`max-w-page`, 90rem); 4 columns, 16px margin on a 390px phone.
- Touch targets are at least 44px in the shop (`h-11` buttons and inputs); 32px only in the admin.

## Radius and depth

| Token | Use |
|---|---|
| `rounded-xs` | Inputs, photos, badges, pagination |
| `rounded-sm` | Buttons, alerts, empty states |
| `rounded-md` | Dialogs, cards, Zabawki blocks |
| `rounded-lg` | Large blocks (Zabawki hero) |

Depth is a 1px line by default. `shadow-pop` is the only shadow, and it means "this lies above the page": menus, dialogs, toasts. Product cards and sections have no shadow.

## Components

All in `@multitenant/ui`, typed, accepting native props and `className`. Links inside components go through `LinkProvider` / `UiLink`, so the package does not depend on a router: the storefront provides a component that renders React Router's `Link`, and the default is a plain `<a>`.

| Component | Variants and notes |
|---|---|
| `Button`, `buttonClassName()` | `primary`, `secondary`, `ghost`, `ink`, `danger`; `sm` 32px, `md` 44px, `lg` 52px; `icon` makes it square. Disabled and `aria-disabled` at 45% opacity. Pill with a 2px ink border in Zabawki. |
| `Input`, `TextField` | Label above the field, never a placeholder instead of a label; `optional`, `hint`, `error`, `aside` (e.g. "forgot password" next to the label). An error sets `aria-invalid`, a red outline and a message with an icon wired through `aria-describedby`. |
| `Select`, `SelectField` | Native select with a chevron. |
| `Textarea`, `TextareaField` | Same wiring. |
| `Checkbox` | Checkbox or radio, `ink` tinted, 20px (16px in the admin). |
| `Field`, `FieldError`, `FieldHint`, `controlClassName()`, `labelClassName()` | Building blocks for any other control. |
| `Badge` | Tones `neutral`, `accent`, `success`, `warning`, `danger`, `info`; marks `dot`, `hollow`, `half`, `square`, `none`. Colour plus the shape of the mark, so a status reads without telling colours apart. |
| `OrderStatusBadge` | Pending: warning, hollow. Paid: info, dot. Processing: accent, half. Shipped: neutral, square. Completed: success, dot. Cancelled: danger, no mark, "✕". |
| `Availability` | A line of text, not a pill: `in` (ok, dot), `low` (warn, dot), `order` (accent text, ring), `out` (ink-2, dash). |
| `Alert` | `success`, `info`, `warning`, `danger`; icon, optional `title`, body and `action`. `role="alert"` for warning and danger, `status` otherwise. Flash messages after a redirect work without JavaScript. |
| `ProductCard`, `ProductGrid` | No frame, no shadow. Photo (4:5 or 1:1 per preset), name, price, availability; the whole block is one link. Unavailable products are dimmed. |
| `ProductImage` | A photo or a placeholder with printed layer lines and an optional caption; `tint` 1–4 uses the preset tints. |
| `QuantityStepper`, `QuantityButton`, `QuantityInput` | Minus, value, plus in one 44px frame; `invalid` outlines it in `err`. |
| `Table` and parts | 13px, 34px header, 40px rows, row hover, `numeric` cells right-aligned with tabular figures. |
| `Pagination` | Previous, pages with gaps, next; the current page is a filled `ink` square. `compact` shows "2 / 3" for phones. |
| `Breadcrumbs`, `Tabs`, `SideNav`, `Segmented` | Navigation with `aria-current`. |
| `EmptyState` | Dashed frame, mono eyebrow, heading, text and actions. |
| `Skeleton`, `LoadingBar` | Sunk blocks for the first load; a 3px accent bar at the top after 300ms of waiting. |
| `Card`, `CardTitle`, `CardDescription`, `dialogClassName` | Flat panel with a 1px line; `shadow-pop` only for floating layers. |
| `Dialog` | Native modal `<dialog>` with `dialogClassName` and an `ink` backdrop; Escape and a backdrop click call `onClose`, Tab stays inside, focus returns to the opener. Used by the media picker and the gallery lightbox. |
| `StoreLogo` | A safe `logoUrl`, or the preset wordmark: layered mark and "druk**3d**" in Druk, a frame mark and "Auto**/**gadżety" in Auto, the name in an accent pill in Zabawki. |
| `BrandScope` | Applies a store theme and preset to a subtree. |
| `Kbd`, `Dot` | Keyboard hint, colour dot. |
| Icons | `SearchIcon`, `UserIcon`, `BagIcon`, `MenuIcon`, `ChevronDownIcon`, `ChevronLeftIcon`, `ArrowRightIcon`, `PlusIcon`, `MinusIcon`, `TrashIcon`, `CheckIcon`, `InfoIcon`, `WarningIcon`, `ErrorIcon` and more, 1.75px stroke, `currentColor`. |

## Light and dark mode

- Colours use `light-dark()`, so one set of variables serves both modes, driven by `color-scheme`.
- The default follows the system (`prefers-color-scheme`). `data-theme="light"` or `data-theme="dark"` on any element forces a mode for that subtree; the Auto store uses it for its dark header and hero, and every store for its dark footer band where the design asks for one.
- Tokens follow the nearest `data-theme`, because `light-dark()` resolves against the element's own `color-scheme`. The `dark:` variant handles the system preference, a dark scope and a light scope nested in a dark one. Components use tokens, not `dark:`.

## Transitional aliases

The admin panel is being moved to the new tokens. Until it is, `theme.css` keeps the old token names as aliases of the new ones in two clearly separated `@theme` blocks (`canvas` → `bg`, `ink-secondary` → `ink-2`, `hairline` → `line`, `success` → `ok`, `display-*`, `heading-*`, `body*`, `caption`, `micro` text sizes, `shadow-raised`, `max-w-content`), and `Card` still accepts `tone="warm"` and `elevation="raised"`. New code uses only the names above; the aliases are deleted when the admin no longer references them.

## Do

- Use semantic tokens (`bg-bg`, `text-ink-2`, `border-line`, `bg-accent`), never raw hex or Tailwind palette colours. The default palette is disabled, so `text-gray-500` does not exist.
- Use the `heading` utility on every heading, so the preset decides its character.
- Put data in `mono`: SKU, dimensions, print time, order numbers, counts.
- Keep one filled primary button per section; `secondary`, `ghost` or `ink` for the rest.
- Use `accent-text` for accent-coloured text and links, `accent` only for fills.
- Use tabular figures for every number a user compares.
- Check every screen in both modes and in all three presets.

## Don't

- Don't use violet, lavender or purple anywhere, including charts.
- Don't use the accent for body text or large decorative areas; it marks the action. (The Zabawki hero is the one deliberate exception: a yellow block with ink text.)
- Don't add shadows to cards or sections; depth is a line.
- Don't use a placeholder instead of a label, or colour alone for a status.
- Don't shrink storefront touch targets below 44px.
- Don't set store colours with inline hex in components; go through `storeThemeStyle` and the presets.
