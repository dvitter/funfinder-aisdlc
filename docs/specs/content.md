# Spec: Content

> Part of the [product spec](../spec.md). What an item is, the categories, where the data comes from today, and the data model.

## Behavior
| ID | Behavior |
|----|----------|
| FR-9 | **One item model.** Events and sights share a single item model (type, title, description, category, location, venue, address, start/end for events, opening hours and time zone for sights, popularity, source and attribution, status). |
| FR-10 | **Categories.** There are eight: Music & concerts, Sports & outdoors, Arts & culture, Food & drink, Family & kids, Nightlife & social, Community & learning, Film & comedy. |
| FR-11 | **Current data.** Items come from seed data only: sample items the API seeds in Development (Chicago, New York, Austin), and the Washington, DC test set (`data/seeding/dc-seed-data.csv`, 244 items: 97 sights and 147 events, Dec 2026 to Mar 2027, within 50 miles of Washington, DC). The `seed-events` project skill loads the DC set into an empty database and never overwrites existing data. Venues are real; event listings are invented test data. There is no third-party ingestion, scraping or user submission yet. |

## API
| Route | Purpose |
|-------|---------|
| `GET /api/categories` | Category list. |

Item search and detail routes are in [discovery.md](discovery.md).

## Data model
- **Item:** id, type (`Event` | `Sight`), title, description, category, location (`geography` point), venue name, address, startsAt/endsAt, opening hours, time zone, popularity, source, source URL, status (`Pending` | `Approved` | `Rejected` | `Hidden` | `Expired`; only `Approved` is served).
- **Category:** id, name.
- **Source:** id, name, attribution text.
