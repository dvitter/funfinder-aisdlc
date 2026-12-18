# Status

> Living snapshot of progress. Update at the end of every work session.

**Last updated:** 2026-12-18
**Current milestone:** M1 (not started)

## Done
- Created initial `docs/intent.md` (human-authored).
- Interviewed the project owner to refine and improve `intent.md`.
- Drafted `docs/spec.md` for the MVP from `intent.md`: functional requirements (FR-1 to FR-29), non-functional requirements (NFR-1 to NFR-12), success metrics, user flows, draft API, ranking approach, data model, and out-of-scope list.
- Interviewed the owner to resolve most spec open questions (US launch; Ticketmaster, OSM/Overpass, Eventbrite; ASP.NET Core Identity; Leaflet + Nominatim; SQL Server `geography`; 8 categories; trust after 3 approvals). Recorded in `spec.md` (Resolved Decisions) and `TECH_STACK.md`.
- Filled in `docs/plan.md`: approach, milestones M1–M6 (plus post-MVP), tasks T1–T44 traced to FR/NFR IDs, testing strategy, risks, open items, decisions log.

## In Progress
- Owner review of `spec.md` and `plan.md`.

## Next
- Start M1 with T1 (scaffold repo layout, tooling, and fill in the Build/Test/Lint commands in `AGENTS.md`) once the owner approves the plan.

## Blockers
- None for M1.

## Open Items
Still unresolved (full list with timing in `plan.md` → Open Items):
- **Eventbrite API access and ToS:** public search is restricted. Eventbrite is deferred to post-MVP unless access is confirmed.
- **Hosted geocoder and tile provider:** the public Nominatim and OSM tile servers are not suitable for production load. Needed before launch (T44).
- **Anonymous local personalization:** whether to remember category choices on the device. Default is local storage only (T9).
- **Production hosting, production database and CI service:** TBD (T44).
- **UI component library:** not chosen (T7).
- **End-to-end test tool:** to be proposed after M3.
- **ToS review records for Ticketmaster and OSM:** needed in M2 (T14).
- **Social features and itinerary/routing:** deferred until after the MVP.

## Notes for Next Session
<!-- Context a fresh agent needs to pick up where this left off. -->
- `intent.md` is human-owned: do not edit without explicit approval.
- `spec.md` and `plan.md` are drafts awaiting owner approval. Assumptions made to fill gaps: "open" means events by start/end time and sights by opening hours, both overlapping the user's free window; web scraping is post-MVP (FR-24, Could); Eventbrite deferred unless access is confirmed; geocoding is proxied and cached through the API.
- No code has been written yet.
- Build/Test/Lint commands in `AGENTS.md` are blank; the real commands are in `TECH_STACK.md`. T1 fills them in.
