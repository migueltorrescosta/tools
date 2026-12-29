# Design

How tools.mptc.uk looks and why. The owner chose this look in November 2026 from renders of the real site (bead w-06a). The colours, sizes and spaces are tokens in `src/lib/styles/tokens.css`, and each page is built from the components in `src/lib/ui`. This page gives the rules those files can't state on their own.

## The look: dawn horizon

- **Background:** a strong warm-to-cool diagonal, peach in the top-left corner and blue in the bottom-right, neutral through the middle, where the content sits (`--bg-start`, `--bg-mid`, `--bg-end`). In dark, a floor deepens only the bottom fifth of the window (`--bg-floor`); dark stays fairly light above it. It is fixed to the window and the boxes scroll over it (`body::before` in `src/lib/styles/base.css`). No grid.
- **Glass boxes:** every box and the top bar are tinted glass that mostly hides the gradient (54% opaque in light, 49% in dark), blurred 18px with a hairline edge, an inner top highlight and a soft shadow (`--box-*` in `tokens.css`). The recipe follows Apple's and Microsoft's material guidance: text never sits on the raw gradient. Asked for less transparency, the boxes turn solid. Controls keep the opaque `--surface`.
- **Space:** airy. Boxes have 24px of padding, the middle spacing steps are 16, 20 and 32px, and the reading column is 72rem.
- **Accent:** one dawn orange (`--accent`). It marks links, the main button, focus and the picked option, and nothing else. Status colours (`--success`, `--warning`, `--danger`) mark states. A colour that carries no meaning (decorative stripes, a tint per item) is left out. The one exception is emoji (owner, 2026-12-10): one per tool and one per group (`emoji` and `GROUP_EMOJI` in `src/lib/routes.ts`), shown before the name on the homepage, in search results, in the breadcrumb and in Related, so a tool is easy to spot. They are `aria-hidden`; nothing else gets emoji.
- **Type:** the system font everywhere. Monospace only for code and values people copy.
- **Section titles:** `Panel` titles are body size over a short accent rule, with no header band.

## The frame

- **Top bar** (`src/routes/+layout.svelte`): the breadcrumb "Tools / Tool name", the search (`ToolSearch`), the tool's own actions (Share and Clear from `PageHeader`'s `actions`, drawn in the bar through `headerActions` in `src/lib/ui/header-actions.svelte.ts`), then the three-way theme switch (`ThemeSwitch`).
- **No title row:** `PageHeader` keeps the h1 for screen readers only. Credits and blog links go in How it works.
- **Theme:** Light, Match device and Dark (`setMode` in `src/lib/theme.svelte.ts`). Match device clears the saved choice. The build keeps `light-dark()` as written (`build.cssTarget` in `vite.config.ts`). Lowered, it would ignore the switch.
- **Search** (`src/lib/ui/ToolSearch.svelte`, on every page): `/` focuses it, results drop down under it, the arrow keys move through them, Enter opens the first and Escape clears, then closes. It matches every word against the name, description, keywords, group and page text, in that order of weight (`searchTools` in `src/lib/search.ts`); a page-text hit quotes where the page says it. The page text is `/search-index.json`, built with the site from each page's `<main>` and its ⓘ texts, and fetched the first time the field gets focus. Empty, it lists the last tools opened in this browser. On a phone it is a button; the field covers the bar while open.
- **Homepage:** one `Panel` per group (`TOOL_GROUPS`, at most five, as the box limit below), stacked on a phone, two or three columns wider.
- **Related:** each tool's two or three `related` tools, linked above the footer line.

## Boxes

- Every box is a `Panel` (`src/lib/ui/Panel.svelte`), a `boxed` `Fold`, or one of the homepage's two boxes (themselves Panels in `src/routes/+page.svelte`). Nothing else draws box chrome.
- No box inside a box.
- Everything on a page sits inside a box, except the footer and step indicators.
- How it works and References are the last lines of the last box.
- At most 5 boxes on a page, counting everything.

## Rules inside a tool

- **The answer first:** a result opens with its `Answer` (`src/lib/ui/Answer.svelte`): a bold headline that states it ("Pizza wins", "Signal X looks like Gamma …"), then one plain sentence, then its detail. Results stay open; tables may fold, charts don't.
- **Settings fold, outputs don't:** run settings go behind the one Advanced line in `RunControls` (`fields` with a `summary`; bind `advancedOpen` to open it when a field inside has an error). A tool's preset sits in the Run box (`preset`), right above Run.
- **Closed lines:** any other fold is a `Fold` (`src/lib/ui/Fold.svelte`): "Label · what it holds", accent label, muted summary. `boxed` gives it Panel chrome, for a whole panel that starts closed.
- **One main button:** Run turns into Stop while running, and Continue appears only after a stop.
- **Help in three layers** (owner, 2026-12-01, after collective):
  - A visible hint (a `Field` hint, or `.hint` in `src/lib/styles/utilities.css`) only for what a person needs to finish the task: a format, a unit, a gesture.
  - An ⓘ (`Info`, or `info` on `Panel` and `Field`) beside a panel, field or chart whose label can't say what it means. Its text is an `InfoTopic` in the route's `lib/help.ts`, within `INFO_LIMITS` (`src/lib/ui/info.ts`, held by `help.spec.ts`). At most one per panel, field or chart, and none that rephrases its label.
  - How it works, for the method; an ⓘ that needs it links there (`#how`).
- **Waiting** for something of unknown length, some seconds or more, is `Waiting` (`src/lib/ui/Waiting.svelte`): one slow light along a thin line, a plain sentence on what is happening, and the seconds so far. Keep the result's space free, so nothing jumps.
- **Icon buttons** name themselves with the `tooltip` action (`src/lib/ui/tooltip.ts`), never `title`.
- **Messages are text:** `Alert` draws its symbol and coloured text, with no box. Errors sit under the field they concern. Inside an existing live region, or for a line that isn't news, pass `live={false}`.
- **Actions that read as text** (Change, Try an example, Pause) are `Button variant="link"`; add `tone="muted"` for a quiet one beside a main action (Undo, Start over).
- **How it works** (`details.how`, `id="how"`, styled in `base.css`) is a quiet link at the end of the last box. It holds the method in at most three short paragraphs, the credits and the blog links. References stay open below it, each note at most 12 words.
- **Destructive actions are quiet:** Clear is grey until it is hovered or armed.
- **Touch:** controls are 36px, and 44px under a coarse pointer (`--control-h`).

## Exceptions

- **What Restaurants Serve** (owner, 2026-12-29: everything on one HD screen, the map across its full width). From 64rem wide its first box spans the window, with 8px and 16px of padding, its settings have their labels beside them, and its list rows are 24px high; on a phone they are 40px instead of 44. The box has no title: its answers are the headings. Text sits on the open sea of the map.
- **Near Everything** (owner, 2026-12-29: one screen, settings in one row at the top, the map over the full width below). From 64rem wide its boxes span the window, up to 120rem, with 8px and 16px of padding and no titles. Picked kinds are buttons that open their slider. What concerns the map (the search under way, a new search, the spot pointed at) sits on it as small opaque cards; on a phone the spot is read out below it. The map services' credits stand on the map. How it works and the references have a box of their own under the first screen.
