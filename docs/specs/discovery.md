# Spec: Discovery

> Part of the [product spec](../spec.md). What FunFinder does today to help a visitor find events and sights: location, radius, free window, results, filters, detail, map, search and ranking.

## Behavior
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

### Sight opening hours
Opening hours use the OpenStreetMap syntax and are evaluated in the item's own time zone. A sight whose hours are missing or can't be parsed (including `24:00` and other unsupported syntax) is shown with an `unknown` open status rather than hidden.

## Screens
- **Discover:** header with a location control and the dark mode toggle, a time-preset sub-navigation, a filter sidebar (time window, radius, location, categories), a result bar with count and List/Map toggle, and a card grid (3 columns on desktop, 2 on tablet, 1 on phone).
- **Item detail:** description, time or hours, address, map and the source link. The header, with the dark mode toggle, is the same on every page.

Style and branding are in [BRAND.md](../BRAND.md); the reference mockup is [mockups/mockup-4-professional-cards.html](../mockups/mockup-4-professional-cards.html). Mockups 1–3 were exploratory and are superseded.

## API
Base path `/api`; conventions are in [platform.md](platform.md).

| Route | Purpose |
|-------|---------|
| `GET /api/items?lat&lng&radiusMiles&from&to&categories&page&pageSize` | Search. `lat` and `lng` are required. `radiusMiles` is 1–100 (default 25). `from` defaults to now and `to` to 24 hours later. `pageSize` is 1–50 (default 20). Returns `items` (each with `distanceMiles` and, for sights, `openStatus`), `page`, `pageSize`, `total` and `truncated`. |
| `GET /api/items/{id}` | Item detail (approved items only; 404 otherwise). |
| `GET /api/geocode?q=` | Place lookup, proxied to Nominatim. `q` is required, at most 200 characters. Results are cached for 1 day, upstream calls are spaced 1 per second with a bounded wait queue (429 when full), and an upstream error or timeout returns 502. The query text is never logged. |

`GET /api/categories` is in [content.md](content.md).

### Search limits
Search takes the 2000 nearest candidates from SQL Server (a `geography` column with a spatial index, radius via `STDistance`), then filters, ranks and pages them in memory. When more than 2000 candidates matched, `truncated` is true, `total` is a lower bound, and the UI shows "N+".

### Ranking
A transparent weighted score, computed per request: `score = w_time·timeFit + w_dist·proximity + w_pop·popularity`. Default weights are 0.4, 0.35 and 0.25 (configuration section `Ranking`). Proximity falls linearly from 1 at the center to 0 at the radius. For an event, time fit is 1.0 when it starts at the window's start, falling to 0.3 at the window's end, and 0.8 if already under way. For a sight it is 0.7, or 0.5 when its hours are unknown. The ranker is pure and deterministic.
