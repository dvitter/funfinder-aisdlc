# Spec: Platform

> Part of the [product spec](../spec.md). Non-functional behavior and API conventions that apply across every area.

## Non-functional behavior
| ID | Behavior |
|----|----------|
| NFR-1 | **Responsive.** Usable from 360 px width to desktop, with no horizontal page scroll. 44 px tap targets. Verified in Chromium at 360, 390, 820 and 1440 px. |
| NFR-2 | **Accessibility.** Keyboard navigation, labels, focus rings and AA contrast fixes are applied. A full automated audit and screen-reader pass are not done yet. Dark mode meets the same WCAG AA contrast (4.5:1 for text, 3:1 for large text and UI components) as light mode, and a unit test checks the color tokens of both modes against those ratios. |
| NFR-3 | **Privacy.** The server does not store the visitor's location or color mode. Both live only in the browser. Typed places are not logged (the HTTP client logging category is set to Warning). |
| NFR-4 | **Security.** CORS is limited to the frontend origin. All request parameters are validated on the server and failures return `ProblemDetails`. The geocode endpoint is rate limited per client IP (20 per minute). |
| NFR-5 | **API conventions.** REST/JSON, camelCase, `ProblemDetails` errors, OpenAPI document (Development), request IDs (`X-Request-Id`) and JSON logs. |
| NFR-6 | **Testing.** Behavior is covered by web unit tests (Vitest), backend unit and integration tests (xUnit against SQL Server), and end-to-end tests (Playwright). `npm test` runs all three. |

## API
Base path `/api`. JSON, camelCase. Errors as `ProblemDetails`.

| Route | Purpose |
|-------|---------|
| `GET /api/health` | Health check. |

Routes for items and geocoding are in [discovery.md](discovery.md); categories are in [content.md](content.md).
