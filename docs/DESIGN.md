# Design system

Visual language for the storefronts and the admin panel. The structure, type scale, spacing rhythm, radii and elevation follow the Stripe analysis from `awesome-design-md`; the colour, the accent and a few rules are our own, chosen for a 3D printing shop and a data-heavy admin.

Live reference: `/styleguide` in the admin (tokens and components in light and dark mode, plus per-store theme previews).

## Where things live

| What | Where |
|---|---|
| Tokens (`@theme`, CSS variables, base layer, `dark` variant) | `packages/ui/src/theme.css` |
| React components | `packages/ui/src/components/*` |
| Per-store theme (`StoreTheme`, `storeThemeStyle`) | `packages/ui/src/store-theme.ts` |
| Contrast, colour maths and the violet guard | `packages/ui/src/color.ts` |
| Logo URL guard | `packages/ui/src/logo-url.ts` |
| Money formatting (`formatMoney`, minor units to `Intl.NumberFormat`) | `packages/ui/src/money.ts` |
| Default palette shared by CSS and TypeScript | `packages/ui/src/palette.ts` |
| Styleguide route | `apps/admin/app/routes/styleguide.tsx`, `apps/admin/app/styleguide/*` |

Both apps load the tokens with two lines in `app/app.css`:

```css
@import "tailwindcss";
@import "@multitenant/ui/theme.css";
```

### Why a workspace package

`@multitenant/ui` is a private pnpm workspace package (`packages/ui`, `workspace:*` in both apps). It is the smallest unit that can hold tokens **and** the React components that depend on them, with one import path and one place to change. Alternatives considered:

- **Duplicating `@theme` in each `app.css`** drifts on the first edit.
- **A relative CSS import** (`../../../packages/...`) works for CSS but not for components, and breaks when an app moves.
- **A Tailwind preset / JS config** no longer exists in Tailwind 4; CSS-first `@theme` is the supported way.

The package ships source (`exports` points at `.ts` and `.css`), so there is no build step: Vite compiles it as part of each app. `theme.css` declares `@source "./"`, so Tailwind in each app scans the package components for class names without extra configuration.

## Colour

### Accent: hot-end orange

| Token | Light | Dark |
|---|---|---|
| `accent` | `#c2410c` | `#ff7a33` |
| `accent-foreground` | `#ffffff` (5.2:1) | `#0f1b2d` (6.7:1) |

Why orange:

- **It is the colour of the process.** A heated nozzle, molten PLA, the glow of a hot-end, safety orange on machine parts. It reads "making things" before any copy does.
- **It is complementary to the navy ink.** Stripe's system rests on a deep navy text colour; a warm accent against a cool neutral gives the strongest contrast with one hue, so the accent can stay rare and still be found instantly.
- **It works for commerce.** Warm accents are a familiar "add to cart" colour without being the alarm red we reserve for `danger`.
- **It is not violet.** Stripe's indigo is the brand, not the structure. Violet and lavender are excluded entirely because storefront pages will later be built with `design-taste-frontend`, which rejects them.
- **It passes AA in both modes.** `#c2410c` is deliberately darker than the obvious `#f97316`, so white text on it and orange text on white both clear 4.5:1. In dark mode the accent lightens to `#ff7a33` and takes navy text.

### Neutrals

Navy-tinted, never pure black or pure grey, following Stripe.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#ffffff` | `#0b1220` | Page background |
| `canvas-soft` | `#f6f8fa` | `#111a2b` | Bands, table header, hover |
| `canvas-warm` | `#f7ede3` | `#1d1813` | Warm interlude (Stripe's cream band) |
| `surface` / `surface-raised` | `#ffffff` | `#111a2b` / `#162135` | Cards, inputs, popovers |
| `surface-inverse` | `#0f1b2d` | `#e8edf4` | Featured / inverted card |
| `ink-inverse` / `ink-inverse-mute` | `#ffffff` / `#b4bfcd` | `#0f1b2d` / `#4a5568` | Text on `surface-inverse` |
| `ink` | `#0f1b2d` | `#e8edf4` | Body text |
| `ink-secondary` | `#2b3a4f` | `#c3cdd9` | Lead paragraphs |
| `ink-mute` | `#56637a` | `#97a3b6` | Captions, labels (≥ 5.7:1) |
| `hairline` | `#e3e8ee` | `#233047` | 1px borders, dividers |
| `hairline-strong` | `#7d8a9c` | `#62738e` | Input borders (≥ 3:1 against the input, non-text) |

### Semantic

Stripe's marketing system has none; an admin needs them. `success #147545`, `warning #8a5a00`, `danger #bd2a3c`, `info #0a63bd` in light mode, lighter equivalents in dark mode, each with a `-soft` fill for badges. Each passes 4.5:1 as text on both the canvas and its own soft fill. `danger-hover` and `danger-press` are solid colours mixed toward `ink`, so the label never loses contrast in a pressed state.

### Charts

Admin charts plot one series in `chart-series`: `#c2410c` in light mode, `#e8692a` in dark mode. It is the brand orange, but a token of its own, because the dark accent `#ff7a33` is too light for a filled mark (OKLCH L 0.725, above the 0.48–0.70 band for dark surfaces) and a store accent must never repaint admin data. Both steps pass the dataviz palette check (lightness band, chroma ≥ 0.10, ≥ 3:1 on the surface). Gridlines use `hairline`, axis text `ink-mute`, values `ink`; text never takes the series colour. Order statuses keep their badge tones (`OrderStatusBadge`) and never become chart series. A chart with more than one series has to pick its hues with the validator first.

### Derived accent tokens

A store sets one colour; the rest is derived by `storeThemeStyle` (and the same values are hard-coded as defaults in `theme.css`, a unit test keeps the two in sync):

| Token | Definition |
|---|---|
| `accent-foreground` | white or navy, whichever contrasts more; the fill is then nudged until the pair reaches 4.5:1 |
| `accent-hover` | fill mixed 12% away from the foreground (darker under white text, lighter under navy text) |
| `accent-press` | fill mixed 24% away from the foreground |
| `accent-text` | accent adjusted for ≥ 4.5:1 as text on the canvas and on `accent-soft` |
| `accent-soft` | 12% accent on canvas (badge and selection fill), computed in CSS |
| `focus-ring` | 35% accent, transparent, computed in CSS |

Moving hover and press away from the foreground means the label only gains contrast as the button is pressed, whatever colour a store picks.

## Typography

Inter (Google Fonts, variable) replaces Stripe's proprietary Sohne, as the analysis recommends. `cv11` (single-storey `a`) is enabled globally, Stripe's `ss01` equivalent.

| Token | Size | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `display-2xl` | 56px | 300 | 1.03 | -0.025em | Storefront hero |
| `display-xl` | 48px | 300 | 1.15 | -0.02em | Section opener |
| `display-lg` | 32px | 300 | 1.1 | -0.02em | Page title |
| `display-md` | 26px | 300 | 1.12 | -0.01em | KPI value, compact title |
| `heading-lg` | 22px | 400 | 1.2 | -0.01em | Card title |
| `heading-md` | 20px | 500 | 1.4 | -0.01em | Form section |
| `heading-sm` | 18px | 500 | 1.4 | 0 | Group label, wordmark |
| `body-lg` | 16px | 400 | 1.5 | 0 | Lead, product description |
| `body` | 15px | 400 | 1.45 | 0 | Default UI text |
| `body-sm` | 14px | 400 | 1.4 | 0 | Tables, dense admin UI |
| `caption` | 13px | 400 | 1.4 | 0 | Helper text, table headers |
| `micro` | 11px | 400 | 1.4 | 0.04em | Uppercase eyebrow |

Differences from Stripe, on purpose:

- **Body is 400, not 300.** Inter at 300 is thinner than Sohne at 300 and gets fragile at 14–15px, especially light-on-dark in the admin. Display sizes keep 300 and negative tracking, which is where the editorial look comes from.
- **Headings step up to 500 below 22px**, so they separate from body text without relying on size alone in dense admin screens.
- **`tabular-nums` on every price, quantity, total and KPI.** Stripe uses it as a financial signal; for us it keeps price columns aligned and prevents totals from jumping in the cart.

## Spacing and layout

- Tailwind's default 4px step (`--spacing: 0.25rem`), used on an 8px rhythm: `2 / 3 / 4 / 6 / 8 / 16` (8 / 12 / 16 / 24 / 32 / 64px) cover almost everything; `0.5` and `1` for fine alignment.
- Container: `max-w-content` (1200px), 16px gutters on mobile, 24px from `sm`.
- Section gaps: 64–96px on storefront pages, 32–48px in the admin.
- Card padding: 24px (`md`) in the admin, 32px (`lg`) for storefront feature cards.

## Radius

| Token | Value | Use |
|---|---|---|
| `rounded-xs` | 4px | Swatches, tiny chrome |
| `rounded-sm` | 6px | Inputs |
| `rounded-md` | 8px | Alerts, code blocks, small cards |
| `rounded-lg` | 12px | Cards, tables, product tiles |
| `rounded-xl` | 16px | Large panels, product gallery |
| `rounded-full` | 9999px | Buttons, badges |

## Elevation

| Level | Token | Use |
|---|---|---|
| 0 | none + `hairline` border | Default card and table |
| 1 | `shadow-raised` | Card lift, product tile on hover |
| 2 | `shadow-floating` | Dropdowns, popovers, cart drawer, inverted card |

Shadows are navy-tinted at 8% in light mode and darker in dark mode, where borders carry most of the separation. We do not use Stripe's gradient mesh: product photography is the storefront's depth medium, and the hero is designed in M6.

## Components

All in `@multitenant/ui`, typed, accept native props and `className`.

| Component | Variants | Notes |
|---|---|---|
| `Button` | `primary`, `secondary`, `ghost`, `danger`; `sm` (32px), `md` (40px) | Pill. `buttonClassName()` styles a `Link` the same way. |
| `Input` | `invalid` | 40px tall, 6px radius, solid `hairline-strong` border, 2px accent outline on keyboard focus (danger when invalid). |
| `TextField` | `label`, `hint`, `error` | Label and message wired with `htmlFor` and `aria-describedby` (merged with a caller's own ids); `error` always sets `aria-invalid`. |
| `Card`, `CardTitle`, `CardDescription` | tone `default` / `soft` / `warm` / `inverse`; elevation `flat` / `raised` / `floating`; padding `md` / `lg` | `CardDescription` switches to `ink-inverse-mute` inside an inverse card. |
| `Badge` | `neutral`, `accent`, `success`, `warning`, `danger`, `info` | Soft fill plus inset ring; order statuses map to tones. |
| `Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell` | `numeric` on cells | Horizontal scroll wrapper; numeric cells are right-aligned with tabular figures. |
| `Field`, `SelectField`, `TextareaField` | `label`, `hint`, `error` | Same wiring as `TextField`; `Field` is the render-prop shell for any other control, `controlClassName()` gives a control the input look. |
| `Select`, `Textarea` | `invalid` | Input look: 6px radius, `hairline-strong` border, accent outline on focus. |
| `Checkbox` | `type` `checkbox` / `radio` | Native control tinted with `accent-color`, wrapped in its label. |
| `Alert` | `success`, `danger`, `warning`, `info` | Soft fill with inset ring, like `Badge`; `role="alert"` for danger, `status` otherwise. Flash messages and form errors. |
| `StoreLogo` | `logoUrl` or wordmark | Renders only same-origin paths (`/…`) or `http:` / `https:` URLs; anything else falls back to an accent square and the store name. |
| `BrandScope` | `theme` | Applies a store theme to a subtree (see below). |

## Light and dark mode

- Colours use `light-dark()`, so a single set of variables serves both modes, driven by `color-scheme`.
- Default follows the system (`prefers-color-scheme`). `data-theme="light"` or `data-theme="dark"` on any element forces a mode for that subtree.
- Tokens follow the nearest `data-theme` at any depth, because `light-dark()` resolves against the element's own `color-scheme`. The `dark:` Tailwind variant handles the system preference, a dark scope, and a light scope nested in a dark one; deeper alternation is not supported. Components therefore use only tokens, never `dark:`.

## Per-store theme

The `stores.theme` jsonb column holds the colours and logo. `GET /api/v1/store` will return it (M1); until then the styleguide uses sample data from `apps/admin/app/styleguide/sample-stores.ts`.

```ts
interface StoreTheme {
  accent?: string | null;
  accentDark?: string | null;
}
```

How it works:

1. `theme.css` declares ten `--brand-accent*` variables (fill, foreground, hover, press and text, for each mode) with hot-end orange defaults.
2. `storeThemeStyle(theme)` validates the input at runtime: only a `#rgb` / `#rrggbb` string is accepted, so malformed JSON or a value that tries to inject CSS is ignored. Violet and lavender hues (HSL 236–320° with any real saturation) are rejected too, so the colour policy holds for store data, not just for our own code. An invalid theme returns no overrides and the store gets the default palette. From one accent it derives the dark-mode accent (lightened until it reaches 6:1 on the dark canvas, unless a valid `accentDark` is given) and the full scale described under "Derived accent tokens".
3. The defaults and the derived tokens are declared on both `:root` and `[data-brand]`. Every `BrandScope` therefore starts from the default palette, so a store without a theme nested inside a branded parent does not inherit the parent's colours. The override works on `<html>` for a whole storefront and on any subtree, e.g. a store preview in the admin.

In the storefront (M6) the root layout will put the style on `<html>`:

```tsx
<html lang={store.locale} style={storeThemeStyle(store.theme)}>
```

The logo is passed to `StoreLogo` as a URL rather than a CSS `url()` variable: it needs alt text, sizing and a fallback, and does not belong in a stylesheet. Only same-origin paths and `http:` / `https:` URLs are rendered. The danger in tenant data is the scheme, not the host: `javascript:`, `data:`, `blob:` or `file:` URLs are refused, while plain `http:` stays allowed because the local API serves its storage over it. Protocol-relative (`//host`) and backslash paths are refused as ambiguous.

## Do

- Use semantic tokens (`bg-canvas`, `text-ink-mute`, `bg-accent`), never raw hex or Tailwind palette colours. The default palette is disabled (`--color-*: initial`), so `text-gray-500` simply does not exist.
- Keep one filled `primary` button per section; use `secondary` or `ghost` for the rest.
- Use `accent-text` for accent-coloured text and links, `accent` only for fills.
- Use `tabular-nums` on every number a user compares: prices, totals, quantities, stock, KPIs.
- Keep display sizes at weight 300 with negative tracking.
- Check both modes in `/styleguide` after changing a token.

## Don't

- Don't use violet, lavender or purple anywhere, including charts. Store accents in that range are rejected by `storeThemeStyle`.
- Don't use the accent for body text, large backgrounds or decoration; it marks the action.
- Don't use `danger` red as a brand or sale colour.
- Don't bump display sizes above weight 300 or body text below 400.
- Don't replace pill buttons with rectangles, or shrink buttons below 32px height.
- Don't add one-off shadows; use `shadow-raised` or `shadow-floating`.
- Don't set store colours with inline hex in components; go through `storeThemeStyle`.
