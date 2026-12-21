# Spec: Dark mode

> Part of the [product spec](../spec.md). The light/dark color mode of the interface.

## Behavior
| ID | Behavior |
|----|----------|
| FR-12 | **Dark mode.** Every page has a light/dark toggle in the header. Light is the default for a first-time visitor, and the choice is saved in the browser's local storage and applied again on the next visit and after a reload. The app does not follow the device's own dark mode setting. Light mode looks as it did before dark mode existed, apart from the toggle. The mode covers the whole interface: cards, filters, dialogs, messages and the map's popups and controls. The OpenStreetMap map tiles stay light in both modes. Colors come from the tokens in [BRAND.md](../BRAND.md); components do not override them per mode. |

Accessibility and privacy of the mode are covered in [platform.md](platform.md) (NFR-2, NFR-3).
