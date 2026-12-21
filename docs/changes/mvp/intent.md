# Intent

## Problem
I want an application that helps me find fun things to do in my free time, such as on weekends, holidays or in the evenings. Finding what's on nearby today means checking many sites, and most of the results don't match what I like.

## Goals
- Show nearby events and sights that are open or happening when I'm free and that match my interests.
- Let me set how far I'm willing to go (a configurable radius around my location, measured in miles).
- Be a public, responsive web app that works on phone and desktop without installing anything.
- Aggregate events and sights from several sources: third-party APIs, web scraping, and user-submitted entries.
- Learn from my behavior and feedback so recommendations improve over time.

## Non-Goals
- Ticket purchasing or payments (link out to the source only).
- Tools for organizers or venues (dashboards, promotion, analytics).
- Native mobile apps (web only for now).

Not yet decided, so not excluded: social features, and itinerary or routing.

## Users / Stakeholders
- **Anonymous users** see events local to them. Results are not filtered or tailored to interests.
- **Authenticated users** can:
  - choose interests from a category list and add free-text interests;
  - rate recommendations explicitly (thumbs up or down);
  - have implicit signals recorded (clicks, saves, events they attended or showed interest in).

  The system uses all of this to tailor future recommendations.
- **Contributors** are users who submit events or sights.
- **Owner/operator:** me. The product is public, so it needs to handle many users.

## Success Criteria
- Users see only local events that match their interests.
- Recommendations get better over time. The measure is that the click/save rate on recommendations rises as a user's history grows.
- A new visitor sees useful nearby events within seconds, with no signup required.

## Constraints & Principles
- **Fast, simple UX:** useful in seconds, with no signup wall for browsing.
- **Privacy-first:**
  - collect minimal data;
  - don't store precise location without need;
  - make interest and behavior data visible to the user and deletable on request.
- Because the product is public, scraping and API use must respect source terms of service and rate limits. User-submitted content needs basic moderation.

## Open Questions
- Are social features or itinerary/routing in scope later?
- Which data sources come first? (Launch region decided: the United States, with Washington, DC as the default starting city.)
- What moderation approach should user-submitted events use?
- Should "open" cover both venue opening hours and event start times?
