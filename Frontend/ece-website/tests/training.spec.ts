import { test, expect, type Page } from "@playwright/test";
import { sessionLifecycle, type SessionRecord } from "../src/lib/api/sessions";

const now = "2026-11-30T20:32:05.516Z";
const session = {
  id: 1, slug: "today", title: "Today's training", description: "CMS content",
  published: true, availability: "OPEN", lifecycle: "OPEN",
  startDate: "2026-11-30", endDate: "2026-12-07", opensAt: null,
  registrationDeadline: "2026-11-30T22:59:59Z",
  registrationUrl: "https://example.org/register", category: "Education",
  audience: "Educators", format: "Workshop", language: "Macedonian", cost: "Free",
  learningObjectives: "Inclusive learning", trainingMethods: "Participation",
} as SessionRecord;
const expired = { ...session, id: 2, title: "Expired registration", lifecycle: "CLOSED",
  opensAt: "2026-11-30T20:30:59Z", registrationDeadline: "2026-11-30T20:31:48Z" } as SessionRecord;

test("training dates, expired staging deadline and Skopje boundaries match backend rules", () => {
  for (const [record, time, expected] of [
    [session, "2026-11-29T12:00:00Z", "OPEN"],
    [session, now, "OPEN"], [expired, now, "CLOSED"],
    [expired, "2026-11-30T20:30:58Z", "UPCOMING"],
    [expired, "2026-11-30T20:30:59Z", "OPEN"],
    [expired, "2026-11-30T20:31:48Z", "CLOSED"],
    [{ ...session, availability: "CLOSED" }, now, "CLOSED"],
    [{ ...session, endDate: "2026-11-29" }, now, "CLOSED"],
    [{ ...session, endDate: "2026-11-30", registrationDeadline: null }, "2026-11-30T22:59:59Z", "OPEN"],
    [{ ...session, endDate: "2026-11-30", registrationDeadline: null }, "2026-11-30T23:00:00Z", "CLOSED"],
  ] as const) expect(sessionLifecycle(record as SessionRecord, Date.parse(time))).toBe(expected);
});

async function load(page: Page, records: SessionRecord[]) {
  await page.clock.install({ time: new Date(now) });
  await page.route("**/api/training/sessions", r => r.fulfill({ json: records }));
  await page.goto("/training/");
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

for (const width of [1920, 1440, 1280, 1024, 768, 390, 375]) {
  test(`training assets, status and responsive composition at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    await load(page, [session, expired,
      { ...session, id: 3, title: "Upcoming training", availability: "UPCOMING", lifecycle: "UPCOMING" },
      { ...session, id: 4, title: "Training without a registration link", registrationUrl: null },
    ]);
    const areas = page.getByRole("region", { name: "Training areas" });
    const expected = ["Rectangle%20156.png", "sport-wellbeing.webp", "technology.webp", "environment.webp", "prison-education.webp", "specialized-learning.webp", "tailor-made.webp"];
    for (const file of expected) await expect(areas.locator(`img[src$="${file}"]`)).toHaveCount(1);
    await expect(page.locator('img[src$="non-formal-education.webp"]')).toHaveCount(1);
    expect(await page.locator("main img").evaluateAll(images => images.every(i => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const boxes = await areas.locator("article").evaluateAll(articles => articles.map(a => a.getBoundingClientRect().toJSON()));
    if (width > 700) { expect(boxes[0].y).toBe(boxes[1].y); expect(boxes[1].x).toBeGreaterThan(boxes[0].x); }
    else { expect(boxes[1].y).toBeGreaterThan(boxes[0].y); expect(boxes[1].x).toBe(boxes[0].x); }
    const register = page.getByRole("link", { name: "Open", exact: true });
    const closed = page.getByText("CLOSED", { exact: true }).last();
    const upcoming = page.getByText("UPCOMING", { exact: true }).last();
    const missingLink = page.getByText("Link not supplied", { exact: true });
    for (const control of [register, closed, upcoming, missingLink]) await expect(control).toHaveCSS("background-color", "rgb(33, 44, 93)");
    await expect(register).toHaveCSS("color", "rgb(0, 226, 188)");
    await expect(closed).toHaveCSS("color", "rgb(254, 100, 100)");
    await expect(register).toHaveAttribute("href", session.registrationUrl!);
    expect(await closed.evaluate(e => e.tagName)).toBe("SPAN");
    await register.hover();
    await expect(register).toHaveCSS("color", "rgb(0, 226, 188)");
    await register.focus();
    await expect(register).toHaveCSS("background-color", "rgb(33, 44, 93)");
    await expect(register).toHaveCSS("outline-style", "solid");
    await register.evaluate(e => (e as HTMLElement).blur());
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ path: info.outputPath(`training-${width}.png`), fullPage: true, animations: "disabled" });
    const areaBox = await areas.boundingBox();
    await page.screenshot({ path: info.outputPath(`areas-${width}.png`), clip: areaBox!, fullPage: true, animations: "disabled" });
    expect(errors).toEqual([]);
  });
}

test("empty training and open training without a link remain non-actionable", async ({ page }) => {
  await load(page, []);
  await expect(page.getByText("No published training sessions yet.")).toBeVisible();
  await page.route("**/api/training/sessions", r => r.fulfill({ json: [{ ...session, registrationUrl: null }] }));
  await page.reload();
  await expect(page.getByText("Link not supplied")).toHaveCSS("color", "rgb(0, 226, 188)");
  await expect(page.getByRole("link", { name: "Open", exact: true })).toHaveCount(0);
});

test("admin training defaults and datetime payload preserve Skopje instants", async ({ page }) => {
  let saved: Record<string, unknown> | undefined;
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me") return route.fulfill({ json: { username: "editor", role: "ADMIN" } });
    if (path === "/api/auth/csrf") return route.fulfill({ json: { token: "test", headerName: "X-XSRF-TOKEN" } });
    if (route.request().method() === "POST" && path === "/api/training/admin") {
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ...saved, id: 10, lifecycle: "UNPUBLISHED" } });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/admin/");
  await page.getByRole("navigation", { name: "Admin navigation" }).getByRole("button", { name: /^Training/ }).click();
  await page.getByRole("button", { name: "Add session" }).click();
  await expect(page.getByRole("combobox", { name: "Availability", exact: true })).toHaveValue("OPEN");
  await expect(page.getByRole("combobox", { name: "Publication", exact: true })).toHaveValue("false");
  await page.getByLabel("Title *", { exact: true }).fill("Same-day training");
  await page.getByLabel("Slug *", { exact: true }).fill("same-day");
  await page.getByLabel("Start Date", { exact: true }).fill("2026-11-30");
  await page.getByLabel("Registration Deadline", { exact: true }).fill("2026-11-30T23:59:59");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByText("Saved to the content database.")).toBeVisible();
  expect(saved).toMatchObject({ published: false, availability: "OPEN", startDate: "2026-11-30", registrationDeadline: "2026-11-30T22:59:59.000Z" });
});
