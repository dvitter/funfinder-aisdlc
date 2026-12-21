# Specification

> What FunFinder is and does **today**. This is the single source of truth for current behavior: it describes the product as built, not as planned. Planned work lives in [changes/](changes/), one folder per change. When a change merges, update this file and the area files it touches so they describe the new behavior.
>
> This file is the summary and the index. The detail lives in one file per product area in [specs/](specs/).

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
A visitor opens the app, which starts on Washington, DC, and picks a place, a radius and when they are free. They get a ranked list or map of events and sights, filter by category, and open an item to see its details and go to the original source. A light/dark toggle sits in every header. All data is seed data for now.

## Areas
| Area | File | Covers |
|------|------|--------|
| Discovery | [specs/discovery.md](specs/discovery.md) | FR-1 to FR-8: location, radius, free window, results, categories filter, detail, map, ranking; sight opening hours; screens; search, item and geocode API; search limits |
| Content | [specs/content.md](specs/content.md) | FR-9 to FR-11: item model, categories, current data; categories API; data model |
| Dark mode | [specs/dark-mode.md](specs/dark-mode.md) | FR-12: the light/dark toggle and its behavior |
| Platform | [specs/platform.md](specs/platform.md) | NFR-1 to NFR-6: responsive, accessibility, privacy, security, API conventions, testing; health API |

Style and branding are in [BRAND.md](BRAND.md).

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
