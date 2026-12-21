# Brand and Visual Style

> Style and branding for FunFinder's UI. Source of truth: [mockups/mockup-4-professional-cards.html](mockups/mockup-4-professional-cards.html). Requirements live in [spec.md](spec.md); implementation order in [changes/mvp/plan.md](changes/mvp/plan.md).

## Direction
A **professional, trustworthy, information-dense** look. It borrows the clean social-feed feel of Facebook (light gray canvas, white rounded cards, one blue for interaction) and the marketplace clarity of Amazon (dark navy header, orange accent, a filter sidebar with counts, a bold yellow primary button, teal links).

The earlier exploration, [mockup-3](mockups/mockup-3-mobile-cards.html), was too bright (purple/pink gradients, saturated card images). Avoid gradients and saturated fills. Color should signal state or action, not decorate.

Mockups 1 and 2 were also explored and are not the chosen direction. Mockup 4 supersedes mockup 3.

## Name and logo
- Wordmark: **Fun**Finder, set in bold system sans, with "Finder" in orange. Same weight, same size.
- On dark backgrounds: "Fun" is white and "Finder" is `--star` orange.
- On light backgrounds (if needed): "Fun" in `--ink` and "Finder" in `--star`. Do not use the orange for body text on white.
- No icon or symbol mark yet. Add one later only with the owner's approval.

## Color tokens
Implement as CSS custom properties (names match the mockup).

| Token | Hex | Use |
|-------|-----|-----|
| `--nav` | `#131921` | Top header |
| `--nav2` | `#232f3e` | Sub-navigation strip, footer |
| `--bg` | `#f0f2f5` | Page background, inactive chips and buttons |
| `--card` | `#ffffff` | Cards and panels |
| `--ink` | `#1c1e21` | Primary text |
| `--mut` | `#65676b` | Secondary text |
| `--line` | `#dddfe2` | Dividers, borders |
| `--blue` | `#1877f2` | Selected state, primary action, focus |
| `--blue-d` | `#166fe5` | Hover/pressed blue; also the text-safe blue (see Accessibility) |
| `--blue-l` | `#e7f3ff` | Selected chip background, "why recommended" tag |
| `--link` | `#007185` | Source links and in-text links |
| `--cta` | `#ffd814` | Primary conversion button ("View details") |
| `--cta-b` | `#fcd200` | CTA border |
| `--star` | `#ff9900` | Logo accent, search button, active-nav underline |
| Success | `#0a7d2c` | "Open" / "Always open" |
| Favorite | `#e41e3f` | Saved (filled heart) |

**Rules**
- Blue = "this is selected / this is an action in the app". Yellow = the single main button on a card. Orange = brand accent only. Teal = links out to a source.
- One yellow button per card. Do not place yellow and blue primary buttons side by side.
- Category image tiles use pale tints (`#e7eefc`, `#e6f4ea`, `#fff3e0`, `#e3f2fd`, `#fce4ec`, `#e0f2f1`), one per category. Never saturated fills or gradients.

## Dark mode
A manual toggle in the header switches `<html data-theme="dark">` ([spec.md](spec.md) FR-12). Light is the default. Only colors change: `tokens.css` has one set of values per mode, and components read the tokens, so there are no per-component dark overrides. Every color token has a dark value (a unit test checks this), and a unit test checks the WCAG AA contrast of the text, link, button and focus pairs in both modes.

| Token | Dark | Note |
|-------|------|------|
| `--nav` / `--nav2` | `#0b0f14` / `#151c24` | Header; sub-navigation and footer. Text on them stays white (`--on-nav`) |
| `--bg` | `#121417` | Page background, inactive pills |
| `--card` | `#1c1f24` | Cards, panels, map popup |
| `--ink` / `--mut` | `#e4e6eb` / `#a8abb0` | Primary and secondary text |
| `--line` | `#3a3d42` | Dividers and borders |
| `--blue-d` | `#166fe5` | Unchanged: still the fill for white-on-blue buttons |
| `--blue-t` / `--blue-l` | `#8ab4ff` / `#1c3050` | Selected pills and tags: light blue text on a deep blue fill |
| `--focus` | `#6aa9ff` | Focus ring (`--blue-d` in light mode) |
| `--link` | `#4fc3d9` | Source links |
| `--success` / `--error` / `--favorite` | `#4cc572` / `#ff8a80` / `#ff6b81` | Lighter so they read on dark cards |
| `--seg-bg` / `--seg-on` | `#2a2e34` / `#3a3f46` | List/Map toggle and secondary button |
| `--tint-0`..`--tint-5` | deep tints of the six pale light tints | Card image area. Still one per category, no gradients |

Unchanged in dark mode: the yellow CTA with its dark text, the orange `--star`, the wordmark, and the map markers.

**Map.** The OpenStreetMap tiles stay light in both modes. Markers keep their colors so they read on the tiles. The popup and the zoom buttons use the dark tokens (a zoom button at its limit keeps a dimmed look in both modes), and the attribution stays as it is over the tiles.

**Toggle.** A bordered button in the header, labelled "Dark mode", with `aria-pressed` and a check mark when on (not color alone). 44 px tall.

## Typography
- System font stack: `system-ui, "Segoe UI", Helvetica, Arial, sans-serif`. No web fonts (speed, privacy).
- Base 14 px (15 px on phones). Line height 1.4.
- Page title 22 px / 20 px on phones, semibold. Card title 16 px, 600. Metadata 13 px in `--mut`. Fine print and attribution 12 px.
- Distance values and counts are semi-bold; labels are regular.

## Shape, spacing and elevation
- Radius: cards and panels 8 px; buttons and pills 6 px; the "View details" button is fully rounded (20 px); category chips on small screens are fully rounded.
- Card shadow: `0 1px 2px rgba(0,0,0,.12)`. No heavy shadows.
- Grid gaps: 12 px desktop, 10 px phone. Page padding: 16 px desktop, 10 px phone. Max content width 1240 px.

## Layout
- **Desktop (≥ 1001 px):** dark header (logo, location block, search, account), sub-nav strip, then a 260 px filter sidebar beside the results. Result cards in 3 columns.
- **Tablet (601–1000 px):** sidebar moves above the results; category filters wrap as pills; 2 columns of cards.
- **Phone (≤ 600 px, tested at 390 px):** header stacks (logo and account, location, full-width search); the sub-nav strip and the time and category filter rows scroll sideways; the Location block moves into the header; cards in one column. No horizontal page scroll at any width.
- Cards in a row have equal height. The source link, thumbs and "View details" stay aligned along the card bottom.

## Components
- **Header:** `--nav` background, white text, orange search button. The location block ("Delivering events to 📍 Austin, TX") is always visible.
- **Filter sidebar:** a white card with sections (When are you free, Distance, Location, Category). Category rows are checkboxes with a result count on the right.
- **Time preset pill:** gray `--bg`; selected is `--blue-l` with blue text.
- **Event/sight card:** tinted image area, category badge top-left, save heart top-right. Below that come the title, time or "Open until…", distance, an optional "why recommended" tag, then the source link, thumbs up/down and the yellow "View details" button.
- **Result bar:** result count with the active window and radius, sort control, and a List/Map segmented toggle.
- **Icons:** emoji are placeholders in the mockups. Replace with a single consistent icon set when the UI is built (record the choice in [TECH_STACK.md](TECH_STACK.md)).

## Voice
Plain, direct and friendly. Say "Free tonight in Austin?" not "Discover amazing experiences!". No hype words and no exclamation marks in UI copy. Labels name what they do ("Use my current location", "Sign in for 'For you' picks").

## Accessibility notes (WCAG 2.2 AA, NFR-4)
Checked against the mockup colors. Fix these when building, not in the mockup:
- **White text on `--blue` (`#1877f2`) is about 4.2:1.** That is under 4.5:1 for normal-size text. Use `--blue-d` (`#166fe5`, about 4.7:1) as the fill for buttons with white text.
- **Blue text on `--blue-l` (selected pills and "why" tags)** is below 4.5:1. Use a darker blue (about `#0a58ca` or darker) for the text and verify with a contrast tool.
- Passing: `--ink`, `--mut` (on white and on `--bg`), `--link` (about 5.7:1 on white), success green (about 5.3:1), black-ish text on the yellow `--cta`.
- Every interactive element needs a visible focus ring (suggested: 2 px `--blue-d` outline with offset). Tap targets at least 44 px tall on phones: the thumbs buttons and chips in the mockup are slightly smaller and should grow.
- Never rely on color alone: selected chips also show a check or heavier weight; "Open" is also text.
- Emoji icons need text labels or `aria-label`s.

## Not decided
- Whether to use a UI component library or plain CSS with these tokens (plan Open Item, T7). Whichever is chosen must be able to reproduce these tokens.
- A logo mark, favicon and app icon.
- Final map styling (Leaflet with OSM tiles; see [spec.md](spec.md)).
