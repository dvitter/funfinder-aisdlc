import { expect, test, type Page } from "@playwright/test";

const SETTINGS_KEY = "funfinder.settings.v1";
const THEME_KEY = "funfinder.theme.v1";

// The page background (--bg) and card background (--card) in each mode.
const LIGHT_BG = "rgb(240, 242, 245)";
const DARK_BG = "rgb(18, 20, 23)";
const DARK_CARD = "rgb(28, 31, 36)";

/** Chicago, with a window long enough to cover the seeded sample events whenever the suite runs. */
async function chicagoFor4Days(page: Page) {
  const from = new Date();
  const to = new Date(from.getTime() + 4 * 24 * 3_600_000);
  const local = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 16);
  const settings = {
    place: { lat: 41.8781, lng: -87.6298, label: "Chicago, Illinois" },
    radiusMiles: 25,
    preset: "custom",
    custom: { from: local(from), to: local(to) },
    categories: [],
  };
  await page.addInitScript(
    ([k, v]) => {
      // Only seed on the first load so a reload keeps what the app saved.
      if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    },
    [SETTINGS_KEY, JSON.stringify(settings)],
  );
}

const background = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);

const toggle = (page: Page) => page.getByRole("button", { name: "Dark mode" });

test("a first-time visitor sees light mode, with the toggle visible and not pressed", async ({
  page,
}) => {
  await page.goto("/");
  await expect(toggle(page)).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await background(page, "body")).toBe(LIGHT_BG);
  expect(
    await page.evaluate((k) => localStorage.getItem(k), THEME_KEY),
  ).toBeNull();
});

test("the toggle makes the page dark", async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Cloud Gate (The Bean)" }).first(),
  ).toBeVisible();
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page, "body")).toBe(DARK_BG);
  expect(await background(page, ".card.ev")).toBe(DARK_CARD);
});

test("dark mode is remembered after a reload, with no light flash", async ({
  page,
}) => {
  // Record the mode the moment the document is parsed, before the app has run.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { themeAtParse: string | null }).themeAtParse =
        document.documentElement.getAttribute("data-theme");
    });
  });
  await page.goto("/");
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  expect(
    await page.evaluate(
      () => (window as unknown as { themeAtParse: string | null }).themeAtParse,
    ),
  ).toBe("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page, "body")).toBe(DARK_BG);
});

test("switching back to light is remembered too", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await background(page, "body")).toBe(LIGHT_BG);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  expect(await background(page, "body")).toBe(LIGHT_BG);
});

test("the toggle is on the detail page too, and the mode carries between pages", async ({
  page,
}) => {
  await chicagoFor4Days(page);
  await page.goto("/");
  await toggle(page).click();
  await page
    .getByRole("link", {
      name: "View details for Jazz Night at the Green Mill",
    })
    .click();
  await expect(page.getByRole("link", { name: /Go to source/ })).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page, "body")).toBe(DARK_BG);
  expect(await background(page, ".detail")).toBe(DARK_CARD);

  await toggle(page).click();
  await page.getByRole("link", { name: /Back to results/ }).click();
  await expect(page.getByText(/results for/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("in dark mode the map popup and the location panel follow the mode", async ({
  page,
}) => {
  // Do not load tiles from the public OpenStreetMap server during tests.
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
  await chicagoFor4Days(page);
  await page.goto("/");
  await toggle(page).click();

  await page.getByRole("button", { name: /Showing events near/ }).click();
  await expect(page.getByLabel("City or postcode")).toBeVisible();
  expect(await background(page, ".loc-panel")).toBe(DARK_CARD);
  await page.getByRole("button", { name: /Showing events near/ }).click();

  await page.getByRole("button", { name: /Map/ }).click();
  await page.locator("path.leaflet-interactive").nth(1).click({ force: true });
  await expect(page.locator(".leaflet-popup")).toBeVisible();
  expect(await background(page, ".leaflet-popup-content-wrapper")).toBe(
    DARK_CARD,
  );
  expect(await background(page, ".leaflet-bar a")).toBe(DARK_CARD);
  // The map tiles themselves stay light: only the popup and controls change.
  expect(await background(page, ".leaflet-container")).not.toBe(DARK_BG);
});

test("at 360px the toggle is visible and the page does not scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await chicagoFor4Days(page);
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Cloud Gate (The Bean)" }).first(),
  ).toBeVisible();
  for (const dark of [false, true]) {
    if (dark) await toggle(page).click();
    await expect(toggle(page)).toBeInViewport({ ratio: 1 });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  }
});

// Colors of a zoom button at its limit: Leaflet's own disabled look (#f4f4f4 on #bbb) in light mode.
const ZOOM_LIMIT = {
  light: ["rgb(244, 244, 244)", "rgb(187, 187, 187)"],
  dark: ["rgb(22, 24, 28)", "rgb(107, 111, 118)"],
};

for (const mode of ["light", "dark"] as const) {
  test(`a zoom button at its limit still looks disabled in ${mode} mode`, async ({
    page,
  }) => {
    await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
    await chicagoFor4Days(page);
    await page.goto("/");
    if (mode === "dark") await toggle(page).click();
    await page.getByRole("button", { name: /Map/ }).click();
    const zoomIn = page.locator(".leaflet-control-zoom-in");
    await expect(zoomIn).toBeVisible();
    while (
      !(await zoomIn.getAttribute("class"))?.includes("leaflet-disabled")
    ) {
      await zoomIn.click({ force: true });
      await page.waitForTimeout(150);
    }
    await page.mouse.move(700, 700); // off the button, so the hover color does not apply
    await expect(zoomIn).toHaveCSS("background-color", ZOOM_LIMIT[mode][0]);
    await expect(zoomIn).toHaveCSS("color", ZOOM_LIMIT[mode][1]);
  });
}
