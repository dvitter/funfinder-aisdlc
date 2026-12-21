# Steps I took

## Project Setup for AI SDLC
1. Created AI SDLC documents and /docs folder using CC prompt:
    Set a repo up for AI SDLC development with all of the proper files and folders.
    ## Folders to Add
    /docs
    ## Files to Add
    /docs/intent.md
    /docs/spec.md
    /docs/plan.md
    /docs/TECH_STACK.md
    /docs/STATUS.md
    /docs/REVIEW.md
    AGENTS.md

## Design (intent.md)
2. Filled in initial intent.md
3. Asked CC to fill in TECH_STACK.md based on my preferred technologies (C# .NET 10, React, SQL Server)
4. Asked CC to interview me to refine and improve intent.mt
5. Asked CC to read intent.md and fill in specs.md with the requirements and design for the MVP.
6. Asked CC to interview me to resolve open questions.

## Plan (spec.md)
7. Finally asked to fill in the plan.md once specs.md were finalized.
8. Told CC to update STATUS.md by creating a hook for this:
    After every update on files in /docs I want you to update the STATUS.md file, can you setup a hook to do this?
9. Ask "claude mcp add -s project playwright -- npx @playwright/mcp@latest"
10. Asked to "make 3 different mockups of the application home page following the specs.md and take a screenshot of each using Playwright and save it beside the HTML. save these mockups in a folder named /docs/mockups/."
    CC installed Chromium to browse/take screenshots
11. Asked CC to create the .gitignore for me
12. Reviewed the mockups and asked CC to "take mockup-3 and create mockup-4 with a more professional color palette and also make this mobile friendly."
13. Asked "update the plans and specs files to document the mockup style decisions and create a /docs/BRAND.md file to capture the style and branding for this mockup."
14. Requested a project folder structure in the plan.md and made tweaks to web project name.

## Build (plan.md)
15. Did a /clear (clear context) and asked "implement the plan.md" and build the project 
    Started 1:48pm
    Note: it stopped after T2 (1:50pm) and I had to start SQL Server and ask it to continue
    Finished at 2:04pm (for review and next ingesting external data)
16. Created via CC project skills to /run-funfinder and /stop-funfinder to save me a lot of typing

## Test
17. Asked "make sure npm test runs all unit and end-to-end tests and fails if any tests fail. Add it to AGENTS.md and show me any issues that need to be fixed."
    CC added /src/e2e to support testing and ran all tests, making fixes until they passed
    Can now run tests with just "npm test"

## Deploy (REVIEW.md)
18. Code review - pasted in course REVIEW.md for a basic starting template
19. Asked "review branch per /docs/review.md"
20. Asked to fix all important items and bugs.
21. Re-ran review again until important ones resolved.
22. Asked "update the REVIEW.md file to add good code review practices and things to look for like security vulnerabilities with the APIs, redundant or unused code, and poor coding practices."
23. Re-ran review.md with new checks.

## Maintain
Role: Product Owner (once we wrap the initial MVP)

## Final tweaks to initial MVP
1. Added dc-seed-data.csv to seed some events
2. Created a skill to load the seed data /seed-events
3. Changed KM to Miles, changed default radius to 25 miles, and changed the default location from Austin, TX to Washington, DC