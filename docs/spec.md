# Specification

> What the system must do. Derived from [intent.md](intent.md). Implementation details belong in [plan.md](plan.md).

## Overview
FunFinder is a public, responsive web app that shows nearby events and sights that are happening or open when the user is free. Anonymous visitors get a nearby, time-filtered list immediately, with no signup. Signed-in users add interests and give feedback (thumbs up/down, saves, clicks), and the system uses that to rank results for them. Content is aggregated from one or more third-party APIs, plus user-submitted entries that pass moderation. Ticketing, organizer tools and native apps are out of scope.

**MVP scope.** The MVP delivers the core loop: location + radius + time window → ranked list, with accounts, interests, feedback, a simple learning ranker, user submissions with moderation, and privacy controls. Web scraping, social features and itinerary/routing are post-MVP (see [Out of Scope for MVP](#out-of-scope-for-mvp)).

## Functional Requirements
Priority: **Must** = required for MVP, **Should** = target for MVP but can slip, **Could** = post-MVP.

### Discovery (anonymous and authenticated)
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-1 | The user can set their location by browser geolocation or by typing a city/postcode. | Must | Granting geolocation centers results on the device location. Denying it, or typing a place, centers results on the geocoded place. The app never blocks browsing on a denied permission. A first-time visitor is not asked for a location: results start centered on the default city, Washington, DC, and the visitor can change it at any time. |
| FR-2 | The user can set a search radius around their location. | Must | Radius is adjustable (e.g. 1–100 miles, default 25 miles); all distances are shown in miles. Every returned item lies within the radius. The choice persists across visits (local storage for anonymous users, profile for signed-in users). |
| FR-3 | The user can choose when they are free: a preset (Now, Today, Tonight, This weekend) or a custom date/time range. | Must | Results include only events that overlap the window and sights whose opening hours overlap it (or that are always open). Events outside the window are excluded. |
| FR-4 | The app lists matching events and sights, sorted by relevance, with distance and time information. | Must | Each item shows title, category, start/end or "open until", distance, and a source link. List supports paging or infinite scroll. | The search response includes `truncated` (true when more than 2000 nearby candidates matched, so the total is a lower bound and the UI shows "N+").
| FR-5 | The user can filter by category. | Must | Selecting one or more categories restricts results to those categories. |
| FR-6 | The user can view item details and follow a link out to the original source. | Must | Detail view shows description, venue/address, time or hours, and source attribution. The "Go to source" link opens the original page. No ticket purchase is handled in-app. |
| FR-7 | The user can see results on a map as well as in a list. | Should | Items in the result set appear as map pins. Selecting a pin shows its summary. |
| FR-8 | Anonymous users see local results ranked by time and distance and by general popularity, with no interest tailoring. | Must | No sign-in is required. A first-time visitor sees a populated list within 3 s of granting location or entering a place. |

### Accounts and interests
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-9 | A visitor can register, sign in, and sign out. | Must | Registration needs an email and password, or a third-party sign-in (provider TBD). Sessions expire after a configured period. Anonymous browsing still works fully. |
| FR-10 | A signed-in user can select interests from a category list and add free-text interests. | Must | Selected categories and free-text entries are saved, shown on the profile page, and editable. Free-text interests are limited in length and count. |
| FR-11 | A signed-in user can save an item for later and see a list of saved items. | Must | Save and unsave are available on list and detail views. The saved list is visible only to that user. |
| FR-12 | A signed-in user can rate any item thumbs up or thumbs down, and can change or clear the rating. | Must | One rating per user per item. The rating is persisted and reflected on reload. |
| FR-13 | A signed-in user can mark an event as attended or interested. | Should | The flag is persisted and appears on the user's activity history. |

### Personalization and learning
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-14 | For signed-in users, results are ranked using declared interests, explicit ratings, and implicit signals, in addition to time and distance. | Must | An item matching a user's interests ranks above an otherwise equal non-matching one. Thumbs-down items (and, in score, similar low-affinity items) are demoted. Ranking is deterministic for the same inputs. |
| FR-15 | The system records implicit signals: detail views, outbound clicks, saves and attended/interested flags. | Must | Each signal is stored with user, item, type and timestamp. Signals are recorded only for signed-in users. |
| FR-16 | Per-user affinity (category and tag weights) is updated from signals so recommendations improve with history. | Must | After a user gives feedback on a category, the next ranking reflects it. Offline evaluation shows the click/save rate on top-ranked items rises as history grows (see Success Metrics). |
| FR-17 | The user can see why an item was recommended. | Could | Item shows a short reason (e.g. "Matches your interest in live music"). |

### Content aggregation and submission
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-18 | The system ingests events and sights from third-party APIs on a schedule: Ticketmaster Discovery (events), OpenStreetMap/Overpass (sights and venues), and Eventbrite (events, subject to API access; see Open Questions). Launch region is the United States. | Must | A scheduled job pulls data for the launch region, normalizes it into the common item model, de-duplicates it, and upserts it. A failed run does not delete existing data and is logged. |
| FR-19 | Ingestion respects each source's terms of service, rate limits and attribution requirements. | Must | Each source adapter declares its rate limit and attribution text. Source and attribution are shown on every item. No source is used without a recorded ToS review. |
| FR-20 | Items from different sources that describe the same event or place are de-duplicated. | Should | Items with the same normalized title, venue and start time (within tolerance) collapse into one entry that keeps all source links. |
| FR-21 | Signed-in users can submit an event or sight (contributor). | Must | The form requires title, category, location, and a time (events) or hours (sights). Input is validated server-side. The submission is stored as *pending*. |
| FR-22 | Submitted items are moderated before they become publicly visible, except from trusted contributors. A contributor becomes trusted after 3 approved submissions; trusted contributors' submissions publish immediately but remain reportable and reviewable. | Must | Pending items from non-trusted contributors are hidden from discovery until a moderator approves them. Trust is granted automatically on the 3rd approval and a moderator can revoke it. Rejected items are never shown. Moderators can approve, reject (with reason) and edit. Contributors can see the status of their own submissions. |
| FR-23 | Users can report an item as wrong, spam or inappropriate. | Should | Reports are stored and appear in the moderation queue. Items with repeated reports can be auto-hidden pending review. |
| FR-24 | Web scraping as an ingestion source. | Could | Post-MVP. |

### Privacy and data control
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-25 | A signed-in user can view all interest and behavior data held about them. | Must | Profile page lists interests, ratings, saves and recorded signals (or an exportable summary of them). |
| FR-26 | A signed-in user can delete their behavior data, and delete their account. | Must | Deleting behavior data removes signals, ratings and affinity, and resets personalization. Account deletion removes all personal data. Submitted content is either removed or anonymized, as the user chooses. Both complete within 30 days at most (target: immediate). |
| FR-27 | Precise location is not stored by default. | Must | Anonymous location lives only in the client. For signed-in users, only an optional coarse home area (rounded coordinates or city) is stored, and only if the user opts in. The server logs do not retain precise coordinates. |

### Operations
| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-28 | Moderator and admin roles exist with restricted access. | Must | Moderation endpoints and screens are accessible only to users with the moderator role. |
| FR-29 | The owner can see ingestion run status and errors. | Should | A log or admin view shows last run time, item counts and errors per source. |

## Non-Functional Requirements
| ID | Requirement | Target |
|----|-------------|--------|
| NFR-1 | Performance: search response time. | p95 ≤ 500 ms server time for a search at the target data size; first useful list visible ≤ 3 s on a typical mobile connection. |
| NFR-2 | Scalability: support many concurrent public users. | Stateless API that scales horizontally; spatial and time queries are indexed. Sized initially for ≥ 100 requests/s and ~1M items. |
| NFR-3 | Responsive design. | Usable from 360 px width to desktop. Works in current Chrome, Safari, Firefox and Edge, with no install. |
| NFR-4 | Accessibility. | WCAG 2.2 AA for the main flows (keyboard navigation, contrast, labels, focus). |
| NFR-5 | Privacy by design. | Minimal data collection; no third-party tracking without consent; a privacy notice and cookie/consent handling where required (GDPR-style); data export and deletion per FR-25/26. |
| NFR-6 | Security. | HTTPS only; passwords hashed with a modern algorithm; protection against injection, XSS and CSRF; server-side validation on all input; CORS limited to the frontend origin; rate limiting on public and auth endpoints; secrets never committed. |
| NFR-7 | Abuse resistance for submissions. | Rate limits per user, content length limits, HTML sanitization, and moderation before publication. |
| NFR-8 | Reliability. | Ingestion failures are isolated per source and do not affect serving. Stale data is better than no data. Target availability 99.5%. |
| NFR-9 | Observability. | Structured logs, request IDs, and health endpoints. Ingestion and ranking metrics are exposed. |
| NFR-10 | Data freshness. | Event data is refreshed at least daily. Expired events are excluded from results. |
| NFR-11 | Testability. | Every FR has automated tests (API integration and UI component tests). Ranking logic has deterministic unit tests. |
| NFR-12 | API conventions. | Per [TECH_STACK.md](TECH_STACK.md): REST/JSON, camelCase, `ProblemDetails` errors, OpenAPI document. |

## Success Metrics
Traced to the Success Criteria in [intent.md](intent.md).
- **Local and relevant:** 100% of results lie within the chosen radius and overlap the chosen time window (automated test). For signed-in users with interests, the majority of the top-10 match a declared interest or positive affinity.
- **Improves over time:** click/save rate on the top-10 recommendations for users with ≥ 50 recorded signals exceeds the rate for users with < 10 signals.
- **Fast first value:** time from landing to a populated list ≤ 3 s at p75 for anonymous visitors.

## User Flows / Interfaces

### Flows
1. **First visit (anonymous).** Land → app starts in the default city, Washington, DC (user can switch by geolocation or by typing a place) → default radius and "Today/Tonight" window → list of nearby items with map toggle → open detail → follow source link.
2. **Adjust search.** Change radius, time window or categories → list updates in place.
3. **Sign up and personalize.** Register → pick interest categories and optional free-text → results are re-ranked, and a "for you" ordering is shown.
4. **Give feedback.** Thumbs up/down or save on any item. Clicks and views are recorded silently. Ranking improves on later visits.
5. **Contribute.** Signed-in user opens "Submit" → fills form → sees it as *pending* in "My submissions" → receives approved/rejected status.
6. **Moderate.** Moderator opens the queue → reviews pending submissions and reports → approves, rejects (with reason) or edits.
7. **Manage my data.** Profile → view interests, ratings, signals → export, delete behavior data, or delete account.

### Screens
- **Home / Discover:** location control, radius slider, time-window selector, category chips, list/map toggle, result cards.
- **Item detail:** description, time/hours, address, map, rating/save actions, source attribution and link.
- **Sign in / Register.**
- **Profile:** interests, home area (optional), saved items, my submissions, my data (view / delete).
- **Submit item.**
- **Moderation queue** (moderator only).

### Visual design
Style and branding are defined in [BRAND.md](BRAND.md); the reference mockup is [mockups/mockup-4-professional-cards.html](mockups/mockup-4-professional-cards.html) (screenshots beside it). Summary of the decisions:
- **Look:** professional and information-dense, with a Facebook-like light canvas, white rounded cards and blue selected states, and an Amazon-like dark navy header, orange brand accent, yellow primary button and filter sidebar. No bright gradients or saturated fills.
- **Home / Discover layout:** header with a persistent location block and search; a sub-navigation strip with the time presets; a left filter sidebar (time window, radius, location, categories with counts); a result bar with count, sort and List/Map toggle; a card grid of results (3 columns desktop, 2 tablet, 1 phone).
- **Result card contents** (FR-4, FR-6, FR-11, FR-12, FR-17): category badge, title, time or "Open until…", distance, source link and attribution, save heart, thumbs up/down, optional "why recommended" tag, and a "View details" button.
- **Responsive (NFR-3):** verified in the mockup at 390, 820 and 1440 px, with no horizontal page scroll. On phones the time and category filters become sideways-scrolling rows.
- **Accessibility (NFR-4):** the mockup colors have known contrast shortfalls (white on `#1877f2`, blue on pale blue). BRAND.md lists the fixes to apply in the build.
- Mockups 1–3 in [mockups/](mockups/) were exploratory and are superseded by mockup 4.

### API contract (draft)
Base path `/api`. JSON, camelCase. Errors as `ProblemDetails`. Final shapes are published in the OpenAPI document.

| Method & route | Purpose | Auth |
|----------------|---------|------|
| `GET /api/items?lat&lng&radiusMiles&from&to&categories&page` | Search events and sights; ranked; personalized when authenticated | Optional |
| `GET /api/items/{id}` | Item detail | Optional |
| `GET /api/categories` | Category list | None |
| `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` | Account and session (exact mechanism per auth library choice) | None / User |
| `GET/PUT /api/me/profile` | Profile, preferred radius, optional coarse home area | User |
| `GET/PUT /api/me/interests` | Declared interests (categories and free text) | User |
| `PUT/DELETE /api/me/items/{id}/rating` | Thumbs up/down | User |
| `PUT/DELETE /api/me/saved/{id}`, `GET /api/me/saved` | Saved items | User |
| `POST /api/me/signals` | Record implicit signal (view, click, attended, interested) | User |
| `GET /api/me/data` | Export all personal data | User |
| `DELETE /api/me/data`, `DELETE /api/me` | Delete behavior data / delete account | User |
| `POST /api/items` | Submit an item (status = pending) | User |
| `GET /api/me/submissions` | My submissions and their status | User |
| `POST /api/items/{id}/reports` | Report an item | User |
| `GET /api/moderation/queue`, `POST /api/moderation/items/{id}/approve` / `reject`, `PUT /api/moderation/items/{id}` | Moderation | Moderator |

### Ranking (MVP approach)
A transparent weighted score, computed per request: `score = w_time·timeFit + w_dist·proximity + w_pop·popularity + w_interest·interestMatch + w_affinity·learnedAffinity − penalties (thumbs-down, hidden)`. Anonymous users use only the first three terms. Weights are configuration. Affinity is a per-user weight per category/tag, updated from signals with recency decay. A more advanced model is out of scope for MVP.

## Data Model
Conceptual entities and relationships.

- **Item**: id, type (`Event` | `Sight`), title, description, category, tags, location (lat/lng, address, venue), startsAt/endsAt (events), openingHours (sights), sourceId, sourceUrl, sourceExternalId, attribution, status (`Pending` | `Approved` | `Rejected` | `Hidden` | `Expired`), submittedByUserId (nullable), createdAt, updatedAt.
- **Source**: id, name, kind (`Api` | `UserSubmitted`; `Scraper` later), rate limit, attribution text, ToS-reviewed flag, last run info.
- **IngestionRun**: id, sourceId, startedAt, finishedAt, itemsSeen/created/updated, error.
- **Category**: id, name, parent (optional). Initial set: Music & concerts, Sports & outdoors, Arts & culture, Food & drink, Family & kids, Nightlife & social, Community & learning, Film & comedy.
- Item.location is stored as a SQL Server `geography` point with a spatial index. User has an `isTrustedContributor` flag and an approved-submission count.
- **User**: id, email, credentials or external login id, roles (`User` | `Moderator` | `Admin`), createdAt, optional coarse home area, preferred radius.
- **UserInterest**: userId, categoryId or free-text label.
- **UserItemRating**: userId, itemId, value (+1/−1), updatedAt.
- **SavedItem**: userId, itemId, savedAt.
- **UserSignal**: id, userId, itemId, type (`View` | `Click` | `Save` | `Attended` | `Interested`), occurredAt.
- **UserAffinity**: userId, category/tag key, weight, updatedAt.
- **Report**: id, itemId, reporterUserId, reason, status, createdAt.
- **ModerationAction**: id, itemId, moderatorUserId, action, reason, createdAt.

Relationships: a Source has many Items and IngestionRuns. A User has many Interests, Ratings, SavedItems, Signals, Affinities, submitted Items and Reports. An Item has many Ratings, Signals, Reports and ModerationActions. Deleting a user cascades to their interests, ratings, saves, signals and affinities.

Spatial and time queries need indexes on location and on startsAt/endsAt.

## Out of Scope for MVP
- Web scraping sources (FR-24).
- Ticket purchase or payment; organizer or venue tools; native apps (non-goals in intent).
- Social features; itinerary and routing (undecided in intent, deferred).
- Advanced ML recommenders (the MVP uses the weighted scoring above).
- Multiple launch regions.

## Open Questions
- **Eventbrite access:** Eventbrite has restricted public event search. Confirm API access, or the approach, before building that adapter; Ticketmaster and OSM are unaffected. ToS review needed for all three sources (FR-19).
- **Nominatim/OSM tile limits:** the public Nominatim and tile servers have strict usage policies (no heavy use, attribution, caching). Decide on a hosted or self-hosted service before public launch.
- **Anonymous personalization:** should an anonymous user's local choices (categories chosen on the Discover page) be remembered on the device? The spec allows this in local storage only.
- **Social features and itinerary/routing:** deferred; revisit after the MVP.

## Resolved Decisions
| Date | Decision |
|------|----------|
| 2026-12-18 | Launch region: United States. |
| 2026-12-18 | First sources: Ticketmaster Discovery API, OpenStreetMap/Overpass, Eventbrite. |
| 2026-12-18 | "Open" means events by start/end time and sights by opening hours, both overlapping the free window. |
| 2026-12-18 | Moderation: pre-moderate, with contributors trusted after 3 approvals (FR-22). |
| 2026-12-18 | Auth: ASP.NET Core Identity. |
| 2026-12-18 | Maps: Leaflet with OSM tiles; geocoding via Nominatim. |
| 2026-12-18 | Radius queries: SQL Server `geography` type with spatial index via EF Core NetTopologySuite. |
| 2026-12-18 | Initial categories: the eight listed in the Data Model. |
| 2026-12-18 | Social features and itinerary/routing: neither in the MVP; revisit later. |
| 2026-12-21 | Units: US customary. The radius and all distances are in miles (API `radiusMiles` 1-100, default 25; results carry `distanceMiles`). |
| 2026-12-21 | Default starting city: Washington, DC (38.9072, -77.0369). First-time visitors start there with no location prompt; saved settings with no place fall back to it. |
| 2026-12-21 | Initial test dataset: `data/seeding/dc-seed-data.csv`, 244 items (97 sights, 147 events, Dec 2026 to Mar 2027) within 50 miles of Washington, DC. Loaded only into an empty database by the `seed-events` project skill; existing data is never overwritten. Venues are real, event listings are invented test data. |
| 2026-12-18 | Visual style: professional card-grid look inspired by Facebook and Amazon (navy header, blue selected states, orange accent, yellow primary button, pale tints). Reference: mockup 4; details in [BRAND.md](BRAND.md). |
