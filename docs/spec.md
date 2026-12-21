# Specification

> What FunFinder is and does **today**. This is the single source of truth for current behavior: it describes the product as built, not as planned. Planned work lives in [changes/](changes/), one folder per change. When a change merges, update this file so it describes the new behavior.

## Problem
People want to find fun things to do in their free time, such as on weekends, holidays or in the evenings. Finding what's on nearby today means checking many sites, and most of the results don't match what they like.

FunFinder is a public, responsive web app that shows nearby events and sights that are happening or open when the user is free. A visitor sees useful results within seconds, with no signup.

## Users
- **Anonymous visitors** (the only kind today) see events and sights local to them. Results are not tailored to interests.

## Principles
- **Fast, simple UX:** useful in seconds, with no signup wall for browsing.
- **Privacy-first:** collect minimal data and don't store precise location without need.
- **Public product:** it must handle many users, and any future data source must respect its terms of service and rate limits.

## Out of scope
- Ticket purchasing or payments (the app links out to the source only).
- Tools for organizers or venues.
- Native mobile apps (web only).

## What the product does today

### Discovery
| ID | Behavior |
|----|----------|
| FR-1 | **Location.** A first-time visitor is not asked for a location: results start centered on the default city, Washington, DC (38.9072, -77.0369). The visitor can change the place by browser geolocation or by typing a city or postcode (geocoded by the API). Denying geolocation never blocks browsing. Saved settings with no place fall back to the default city. |
| FR-2 | **Radius.** The user sets a search radius of 1–100 miles (default 25). All distances are shown in miles. Every returned item lies within the radius. The choice is saved in the browser's local storage. |
| FR-3 | **Free window.** The user picks when they are free: Now (next 2 hours), Today, Tonight, This weekend, or a custom date/time range. An event is included if it overlaps the window (inclusive at both ends; an event with no end time counts as an instant at its start). A sight is included if its opening hours overlap the window or it is always open. A window may be at most 31 days. |
| FR-4 | **Results.** Matching events and sights are listed by relevance (see Ranking), as cards with title, category, time or "open" status, distance and a source link, with paging. The response says when it is truncated (see Search limits). |
| FR-5 | **Categories.** The user can filter by one or more categories. |
| FR-6 | **Detail.** An item's detail page shows description, venue and address, time or hours, and source attribution, with a "Go to source" link out to the original page. Only approved items are visible. |
| FR-7 | **Map.** Results can be shown on a map (Leaflet with OpenStreetMap tiles) as well as a list, with a List/Map toggle. Selecting a pin shows the item's summary. |
| FR-8 | **Anonymous ranking.** Results are ranked by time fit, distance and general popularity. |
| FR-12 | **Dark mode.** Every page has a light/dark toggle in the header. Light is the default for a first-time visitor, and the choice is saved in the browser's local storage and applied again on the next visit and after a reload. The app does not follow the device's own dark mode setting. Light mode looks as it did before dark mode existed, apart from the toggle. The mode covers the whole interface: cards, filters, dialogs, messages and the map's popups and controls. The OpenStreetMap map tiles stay light in both modes. Colors come from the tokens in [BRAND.md](BRAND.md); components do not override them per mode. |

### Content
| ID | Behavior |
|----|----------|
| FR-9 | **One item model.** Events and sights share a single item model (type, title, description, category, location, venue, address, start/end for events, opening hours and time zone for sights, popularity, source and attribution, status). |
| FR-10 | **Categories.** There are eight: Music & concerts, Sports & outdoors, Arts & culture, Food & drink, Family & kids, Nightlife & social, Community & learning, Film & comedy. |
| FR-11 | **Current data.** Items come from seed data only: sample items the API seeds in Development (Chicago, New York, Austin), and the Washington, DC test set (`data/seeding/dc-seed-data.csv`, 244 items: 97 sights and 147 events, Dec 2026 to Mar 2027, within 50 miles of Washington, DC). The `seed-events` project skill loads the DC set into an empty database and never overwrites existing data. Venues are real; event listings are invented test data. There is no third-party ingestion, scraping or user submission yet. |

### Sight opening hours
Opening hours use the OpenStreetMap syntax and are evaluated in the item's own time zone. A sight whose hours are missing or can't be parsed (including `24:00` and other unsupported syntax) is shown with an `unknown` open status rather than hidden.

## Non-functional behavior
| ID | Behavior |
|----|----------|
| NFR-1 | **Responsive.** Usable from 360 px width to desktop, with no horizontal page scroll. 44 px tap targets. Verified in Chromium at 360, 390, 820 and 1440 px. |
| NFR-2 | **Accessibility.** Keyboard navigation, labels, focus rings and AA contrast fixes are applied. A full automated audit and screen-reader pass are not done yet. Dark mode meets the same WCAG AA contrast (4.5:1 for text, 3:1 for large text and UI components) as light mode, and a unit test checks the color tokens of both modes against those ratios. |
| NFR-3 | **Privacy.** The server does not store the visitor's location or color mode. Both live only in the browser. Typed places are not logged (the HTTP client logging category is set to Warning). |
| NFR-4 | **Security.** CORS is limited to the frontend origin. All request parameters are validated on the server and failures return `ProblemDetails`. The geocode endpoint is rate limited per client IP (20 per minute). |
| NFR-5 | **API conventions.** REST/JSON, camelCase, `ProblemDetails` errors, OpenAPI document (Development), request IDs (`X-Request-Id`) and JSON logs. |
| NFR-6 | **Testing.** Behavior is covered by web unit tests (Vitest), backend unit and integration tests (xUnit against SQL Server), and end-to-end tests (Playwright). `npm test` runs all three. |

## Screens
- **Discover:** header with a location control and the dark mode toggle, a time-preset sub-navigation, a filter sidebar (time window, radius, location, categories), a result bar with count and List/Map toggle, and a card grid (3 columns on desktop, 2 on tablet, 1 on phone).
- **Item detail:** description, time or hours, address, map and the source link. The header, with the dark mode toggle, is the same on every page.

Style and branding are in [BRAND.md](BRAND.md); the reference mockup is [mockups/mockup-4-professional-cards.html](mockups/mockup-4-professional-cards.html). Mockups 1–3 were exploratory and are superseded.

## API
Base path `/api`. JSON, camelCase. Errors as `ProblemDetails`.

| Route | Purpose |
|-------|---------|
| `GET /api/health` | Health check. |
| `GET /api/categories` | Category list. |
| `GET /api/items?lat&lng&radiusMiles&from&to&categories&page&pageSize` | Search. `lat` and `lng` are required. `radiusMiles` is 1–100 (default 25). `from` defaults to now and `to` to 24 hours later. `pageSize` is 1–50 (default 20). Returns `items` (each with `distanceMiles` and, for sights, `openStatus`), `page`, `pageSize`, `total` and `truncated`. |
| `GET /api/items/{id}` | Item detail (approved items only; 404 otherwise). |
| `GET /api/geocode?q=` | Place lookup, proxied to Nominatim. `q` is required, at most 200 characters. Results are cached for 1 day, upstream calls are spaced 1 per second with a bounded wait queue (429 when full), and an upstream error or timeout returns 502. The query text is never logged. |

### Search limits
Search takes the 2000 nearest candidates from SQL Server (a `geography` column with a spatial index, radius via `STDistance`), then filters, ranks and pages them in memory. When more than 2000 candidates matched, `truncated` is true, `total` is a lower bound, and the UI shows "N+".

### Ranking
A transparent weighted score, computed per request: `score = w_time·timeFit + w_dist·proximity + w_pop·popularity`. Default weights are 0.4, 0.35 and 0.25 (configuration section `Ranking`). Proximity falls linearly from 1 at the center to 0 at the radius. For an event, time fit is 1.0 when it starts at the window's start, falling to 0.3 at the window's end, and 0.8 if already under way. For a sight it is 0.7, or 0.5 when its hours are unknown. The ranker is pure and deterministic.

## Data model
- **Item:** id, type (`Event` | `Sight`), title, description, category, location (`geography` point), venue name, address, startsAt/endsAt, opening hours, time zone, popularity, source, source URL, status (`Pending` | `Approved` | `Rejected` | `Hidden` | `Expired`; only `Approved` is served).
- **Category:** id, name.
- **Source:** id, name, attribution text.

## Not built yet
The product has no accounts, interests, feedback, personalization, third-party ingestion, user submissions, moderation or privacy controls. These are planned in [changes/mvp/plan.md](changes/mvp/plan.md) (see its milestones M2–M6). They are not part of this spec until they are built.

## Open questions
- **Hosted geocoder and tile provider:** the public Nominatim and OSM tile servers have strict usage policies and are not suitable for production load. Decide on a hosted or self-hosted service before public launch.
- **Anonymous local choices:** should categories chosen on the Discover page be remembered on the device (local storage only)?
- **Eventbrite access, ToS review for sources, moderation approach and social/itinerary features** are open questions for later changes; see [changes/mvp/intent.md](changes/mvp/intent.md).

## Decisions
| Date | Decision |
|------|----------|
| 2026-12-18 | Launch region: United States. |
| 2026-12-18 | "Open" means events by start/end time and sights by opening hours, both overlapping the free window. |
| 2026-12-18 | Maps: Leaflet with OSM tiles; geocoding via Nominatim. |
| 2026-12-18 | Radius queries: SQL Server `geography` type with a spatial index via EF Core NetTopologySuite. |
| 2026-12-18 | Visual style: professional card-grid look (navy header, blue selected states, orange accent, yellow primary button). Details in [BRAND.md](BRAND.md). |
| 2026-12-21 | Units: US customary. Radius and all distances are in miles. |
| 2026-12-21 | Default starting city: Washington, DC. First-time visitors start there with no location prompt. |
| 2026-12-21 | Dark mode: a manual toggle only, saved in local storage, light by default. It does not follow the device setting. Map tiles stay light. Phone-specific layout work is not part of it. |
| 2026-12-21 | Initial test dataset: the DC seed CSV, loaded only into an empty database by the `seed-events` skill. |
