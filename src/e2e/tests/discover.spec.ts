import { expect, test, type Page } from '@playwright/test';

const KEY = 'funfinder.settings.v1';

/** Chicago, with a window long enough to cover the seeded sample events whenever the suite runs. */
async function chicagoFor4Days(page: Page, extra: Record<string, unknown> = {}) {
  const from = new Date();
  const to = new Date(from.getTime() + 4 * 24 * 3_600_000);
  const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  const settings = {
    place: { lat: 41.8781, lng: -87.6298, label: 'Chicago, Illinois' },
    radiusMiles: 25,
    preset: 'custom',
    custom: { from: local(from), to: local(to) },
    categories: [],
    ...extra,
  };
  await page.addInitScript(([k, v]) => {
    // Only seed on the first load so a reload keeps what the app saved.
    if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
  }, [KEY, JSON.stringify(settings)]);
}

test('a first-time visitor starts in Washington, DC and can switch place by typing one', async ({ page }) => {
  // Never call the public geocoder from tests.
  await page.route('**/api/geocode*', (route) =>
    route.fulfill({ json: [{ label: 'Chicago, Illinois, United States', lat: 41.8781, lng: -87.6298 }] }),
  );
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Showing events near/ })).toContainText('Washington, District of Columbia');
  await expect(page.getByText(/results for/)).toBeVisible();

  await page.getByRole('button', { name: /Showing events near/ }).click();
  await page.getByLabel('City or postcode').fill('Chicago');
  await page.getByRole('button', { name: 'Find' }).click();
  await page.getByRole('button', { name: 'Chicago, Illinois, United States' }).click();

  await expect(page.getByRole('button', { name: /Showing events near/ })).toContainText('Chicago, Illinois');
  await expect(page.getByText(/results for/)).toBeVisible();
});

test('shows events and sights near the chosen place, with distance and source links', async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Cloud Gate (The Bean)' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Jazz Night at the Green Mill' }).first()).toBeVisible();
  await expect(page.getByText('Always open').first()).toBeVisible();
  await expect(page.getByText(/\d mi\b/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /via Sample data/ }).first()).toHaveAttribute('href', /^https?:/);
  // Items in other cities are outside the radius.
  await expect(page.getByText('Central Park')).toHaveCount(0);
  await expect(page.getByText('Zilker Park')).toHaveCount(0);
});

test('a smaller radius removes far-away items', async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Family Science Saturday' }).first()).toBeVisible(); // ~7.5 miles away
  await page.getByLabel('Distance').fill('5');
  await expect(page.getByRole('link', { name: 'Family Science Saturday' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Cloud Gate (The Bean)' }).first()).toBeVisible();
});

test('the category filter restricts results', async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Cloud Gate (The Bean)' }).first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Music & concerts' }).check();
  await expect(page.getByRole('link', { name: 'Jazz Night at the Green Mill' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cloud Gate (The Bean)' })).toHaveCount(0);
});

test('an item opens its detail page with attribution and a source link', async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'View details for Jazz Night at the Green Mill' }).click();
  await expect(page.getByRole('heading', { name: 'Jazz Night at the Green Mill' })).toBeVisible();
  await expect(page.getByText('Sample data for development')).toBeVisible();
  await expect(page.getByRole('link', { name: /Go to source/ })).toHaveAttribute('href', /^https?:/);
  await page.getByRole('link', { name: /Back to results/ }).click();
  await expect(page.getByText(/results for/)).toBeVisible();
});

test('an unknown item shows a friendly not-found page', async ({ page }) => {
  await page.goto('/items/999999');
  await expect(page.getByRole('heading', { name: /could not find/ })).toBeVisible();
});

test('the map view shows a map with attribution and pins', async ({ page }) => {
  // Do not load tiles from the public OpenStreetMap server during tests.
  await page.route('**/tile.openstreetmap.org/**', (route) => route.abort());
  await chicagoFor4Days(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Map/ }).click();
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
  await expect(page.locator('path.leaflet-interactive').first()).toBeVisible();
});

test('settings persist across a reload', async ({ page }) => {
  await chicagoFor4Days(page);
  await page.goto('/');
  await page.getByLabel('Distance').fill('40');
  await page.reload();
  await expect(page.getByLabel('Distance')).toHaveValue('40');
});

for (const width of [360, 390, 820, 1440]) {
  test(`no horizontal page scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await chicagoFor4Days(page);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Cloud Gate (The Bean)' }).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
}



