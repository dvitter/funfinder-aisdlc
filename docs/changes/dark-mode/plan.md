# Plan: dark mode

**Status: all phases implemented; `npm run check` passes.** Two small differences from the plan as written: the category tint is used only in `ItemCard.tsx` (the detail page has no tint), and a few extra tokens were needed (`--on-nav`, `--on-blue`, `--field-*`, `--focus` and others).

Traces to [intent.md](intent.md) and to FR-12 and NFR-2/3 in [../../spec.md](../../spec.md). No code is written yet.

Approach: the theme is a `data-theme="dark"` attribute on `<html>`. `tokens.css` holds one token set per mode, and every component color reads a token. No new dependencies.

## Decisions

Confirmed by the owner:
- Contrast is gated by the token contrast unit test. No `@axe-core/playwright` and no new dependency.
- The toggle goes in the shared header.
- The dark palette is shown for review in the final screenshots, not before.
- The mode is stored under its own key, `funfinder.theme.v1`.
- The branch merges only when the feature is done.

## Files that change

Paths starting `src/` (except `src/e2e/`) are under `src/FunFinder.Web/`; `src/e2e/` and `docs/` are at the repo root.

**Tokens and styles**
- `src/styles/tokens.css`: add a `:root[data-theme='dark']` block with dark values for every color token. Add new tokens for the colors that are hard-coded today (listed below). The light values stay exactly as they are.
- `src/styles/app.css`: replace the 16 hard-coded colors (`#fff`, `#ccc`, `#e4e6eb`, `#8a8d91`, `#0f1111`, `#b3261e`, `rgb(255 255 255 / 94%)` and others) with tokens. Add the toggle's styles with the 44 px tap target. Add dark rules for Leaflet's popup and zoom controls, reading tokens only. Set `color-scheme` per mode so native controls (date inputs, scrollbars, checkboxes) follow.
- `index.html`: a small inline script that reads the saved mode and sets `data-theme` before the first paint, so a dark visitor never sees a light flash.

**Theme state and UI (new files)**
- `src/hooks/useTheme.tsx` (new): `ThemeProvider` and `useTheme()`. It reads and writes the mode under its own key, `funfinder.theme.v1`, and sets the attribute on `<html>`. A separate key leaves the `funfinder.settings.v1` shape alone and keeps the e2e tests' seeded settings working.
- `src/components/ThemeToggle.tsx` (new): a button with `aria-pressed` and a text label, placed in the header.
- `src/components/Header.tsx`: render the toggle. The header is shared by every route, so the toggle is on Discover, Item detail and the not-found page.
- `src/main.tsx`: wrap the app in `ThemeProvider`.
- `src/test-utils.tsx`: add `ThemeProvider` to `renderApp`.

**Colors set in code, moved to tokens**
- `src/lib/format.ts`: the six category tints (`TINTS`) are inline hex values. Replace them with a category class name, with the tints as tokens in both modes. `src/components/ItemCard.tsx` uses the class.
- `src/components/ResultsMap.tsx`: the marker colors are hex values passed as options. Give the markers class names and style them from tokens. The tile layer is untouched.

**Tests**
- `src/hooks/useTheme.test.tsx`, `src/components/ThemeToggle.test.tsx`, `src/styles/tokens.test.ts` (all new; see Proof).
- `src/lib/format.test.ts`, `src/components/ResultsMap.test.tsx`: update for the class names.
- `src/e2e/tests/dark-mode.spec.ts` (new).

**Docs**
- `docs/BRAND.md`: add the dark token table and the dark contrast notes, and remove "Dark mode (not in the MVP)" from Not decided.
- `docs/spec.md`: already describes the finished behavior. Re-check it at the end.
- `docs/STATUS.md`: update at the end of the session.
- `docs/changes/dark-mode/`: the six screenshots (see Proof).

Not changed: the backend, the API, `TECH_STACK.md` (nothing new is added), `intent.md`, the map tile URL, and the phone layout.

## Order of work

**Phase 1: Tokens, with light mode unchanged.**
1. Move every hard-coded color to a token whose value equals today's color. At this point no dark mode exists.
2. Take baseline screenshots of Discover (list and map) and Item detail at 1440 px before touching anything, and compare them to the same pages after the phase. Light mode must look the same.
3. Run `npm test` and `npm run check`. All of it passes before any dark values exist.

**Phase 2: Dark palette and contrast gate.**
1. Write the dark token set in `tokens.css`, plus `color-scheme`.
2. Write the token contrast test. It parses `tokens.css` and checks each text/background pair, for both modes, against the WCAG AA ratios. Choose the dark values until it passes. In particular, the text-safe blue, `--link`, `--success` and the error red need lighter dark-mode variants.
3. Update BRAND.md with the final values.

**Phase 3: Theme state and toggle.**
1. `useTheme` and `ThemeProvider`, with the inline script in `index.html`. Unit tests first.
2. `ThemeToggle` in the header. Check that it fits at 360 px with no horizontal scroll (NFR-1).

**Phase 4: Every surface follows the mode.**
1. Go through Discover (filters, cards, result bar, paging, empty/loading/error states, the location panel), Item detail, the not-found page and the footer in dark mode.
2. Map: dark popups and zoom controls, class-based markers with dark-safe colors. Attribution text stays readable on the light tiles.

**Phase 5: End-to-end proof, screenshots and wrap-up.**
1. Write `dark-mode.spec.ts`.
2. Capture the six screenshots.
3. Run `npm run check` in full, with SQL Server running, and fix what it finds without weakening a rule.
4. Update spec, BRAND.md, STATUS.md and this plan's status.

## Risks

1. **The intent's contrast check doesn't exist yet.** It says the accessibility rules in `npm run check` also run in dark mode. Today `check` only has ESLint `jsx-a11y`, which is static and checks no colors. Nothing runs in a browser. Plan: the token contrast test in Phase 2 is the gate, with no new dependency. The alternative, `@axe-core/playwright` run on both modes, is a new dependency and needs your approval and a `TECH_STACK.md` entry. I recommend the token test now and axe later if you want a stronger check. Please decide before Phase 2.
2. **Light mode drifts.** Moving colors to tokens could change a pixel. Mitigation: the token values equal the old colors, and Phase 1 compares screenshots before and after.
3. **Flash of light mode on load.** React sets the attribute too late. Mitigation: the inline script in `index.html`. It must also tolerate blocked or corrupt storage, as `useSettings` does.
4. **Colors that tokens don't reach.** Leaflet's own CSS, native form controls, the map markers and the inline category tints. Mitigation: the Phase 4 pass per surface, `color-scheme`, and the class-based markers and tints.
5. **Contrast on dark backgrounds.** The brand's text-safe blue, teal link, success green, error red and yellow CTA are all tuned for light backgrounds. Mitigation: dark variants are chosen against the Phase 2 test, not by eye.
6. **Light map tiles inside a dark page.** The intent keeps the tiles light. It looks abrupt but is a decision. The map's attribution and controls must stay readable over the tiles.
7. **Toggle on narrow screens.** The header is tight at 360 px, and the intent excludes phone layout work. Mitigation: place the toggle so NFR-1 still holds, and test it at 360 px. If it doesn't fit without layout changes, stop and ask.
8. **The spec is ahead of the code.** `spec.md` already describes dark mode as built. It must not be merged to `main` before the feature.
9. **Storage key:** a separate key means a visitor's settings reset doesn't reset the theme. This is acceptable and is the intended behavior.

## Proof

**Unit tests (Vitest)**
- `useTheme.test.tsx`:
  - Defaults to light when nothing is saved.
  - Reads a saved `dark`.
  - Ignores a corrupt or unknown saved value and uses light.
  - Toggling sets `data-theme` on `<html>` and writes the key.
  - Survives storage that throws on read or write.
  - Does not read `prefers-color-scheme` (the device setting is out of scope).
- `ThemeToggle.test.tsx`:
  - Has an accessible name and `aria-pressed`.
  - Clicking switches the mode and flips the label.
  - It is keyboard operable.
- Header and `App.test.tsx`: the toggle is present on the Discover route, the Item detail route and the not-found route.
- `tokens.test.ts` (contrast gate, both modes): text on page and card backgrounds, secondary text, the link, success, error, the text-safe blue on `--blue-l`, white on `--blue-d` and CTA text on `--cta`, all at 4.5:1. Focus ring and control borders at 3:1. A second check confirms the dark block defines every color token the light block does, so no token is left light by mistake.
- `format.test.ts` and `ResultsMap.test.tsx`: updated for the category and marker class names.
- Coverage stays at 80% or above for web and backend.

**End-to-end tests (Playwright, `src/e2e/tests/dark-mode.spec.ts`)**
1. A first-time visitor sees light mode, with the toggle visible and not pressed.
2. Clicking the toggle makes the page dark. `<html>` has `data-theme="dark"` and the page background computes to the dark `--bg`. The toggle is pressed.
3. After a reload, the page is still dark with no light flash: the attribute is present at `DOMContentLoaded`.
4. Toggling back returns to light and a reload stays light.
5. The toggle is present on Discover and on an item's detail page, and the mode carries from one to the other.
6. In dark mode the map view shows the dark popup, and a list-view card and the location panel use the dark tokens.
7. At 360 px the toggle is visible and the page has no horizontal scroll.

**Checks and evidence**
- `npm run check` passes in full (success criterion 1).
- The new e2e test passes (success criterion 2).
- A zoom button at its limit keeps Leaflet's disabled look in both modes (two e2e tests; found in review).
- Screenshots saved in `docs/changes/dark-mode/` (success criterion 3), taken at 1440 px against the E2E database: `discover-list-light.png`, `discover-list-dark.png`, `discover-map-light.png`, `discover-map-dark.png`, `item-detail-light.png`, `item-detail-dark.png`. They are taken with a one-off Playwright run. This is not part of `npm test`, so the suite doesn't write files into docs.
- Phase 1's before/after screenshots show light mode is unchanged.
