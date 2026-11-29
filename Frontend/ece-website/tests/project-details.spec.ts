import { test, expect } from "@playwright/test";

test("arbitrary project slugs use the static shell, refresh, and recover from API outages", async ({ page }) => {
  let unavailable = true;
  await page.route("**/api/projects/slug/created-after-build", route => route.fulfill(
    unavailable ? { status: 503, json: {} } : { json: { slug: "created-after-build", title: "New persisted project", status: "ON_GOING", description: "Saved content" } },
  ));
  await page.goto("/projects/created-after-build/");
  await expect(page.getByRole("heading", { name: "Project unavailable" })).toBeVisible();
  unavailable = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "New persisted project", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Saved content", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to Projects", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
});

test("missing, invalid, and deleted projects never render stale content", async ({ page }) => {
  await page.route("**/api/projects/slug/deleted-project", route => route.fulfill({ status: 404, json: {} }));
  for (const path of ["/projects/deleted-project/", "/projects/invalid_identifier/", "/projects/details/?slug="]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Project not found" })).toBeVisible();
  }
});

for (const width of [1920, 1024, 390]) {
  test(`complete project fields and media retain their layout at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    const image = "/api/uploads/images/summary.png", pdf = "/api/uploads/pdf/project.pdf";
    await page.route("**/api/projects/slug/complete-project", route => route.fulfill({ json: {
      title: "Complete project", slug: "complete-project", status: "PAST", startDate: "2026-01-01", endDate: "2026-12-31",
      programme: "Erasmus+", grantValue: 60000, currency: "EUR", countries: "Italy, North Macedonia", keyAction: "Cooperation", actionType: "Partnerships",
      website: "https://example.org", topics: "Media, Inclusion, ,Media", description: "Saved summary", image, pdfUrl: pdf,
      partnerMediaJson: JSON.stringify(Array.from({ length: 8 }, (_, i) => ({ name: "", alt: `Partner ${i + 1}`, url: `/api/uploads/images/partner-${i}.png` }))),
      contentJson: JSON.stringify(["Background", "Objectives", "Implementation"].flatMap(name => [{ type: "heading", text: name }, { type: "paragraph", text: [{ text: `${name} content from the API. `.repeat(12) }] }])),
    } }));
    await page.route("**/api/uploads/images/**", route => route.fulfill({ contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64") }));
    await page.route("**/api/uploads/pdf/project.pdf", route => route.fulfill({ contentType: "application/pdf", headers: { "Content-Disposition": "attachment; filename=project.pdf" }, body: "%PDF-1.4\n%%EOF" }));
    await page.goto("/projects/complete-project/");
    await expect(page.getByRole("heading", { name: "Complete project", exact: true })).toBeVisible();
    await expect(page.getByText("Completed", { exact: true })).toBeVisible();
    for (const name of ["Summary", "Background", "Objectives", "Implementation", "Partners", "Download"]) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(page.getByText("Italy, North Macedonia", { exact: true })).toBeVisible();
    await expect(page.getByText("Media", { exact: true })).toHaveCount(1);
    await expect(page.getByRole("link", { name: "https://example.org", exact: true })).toHaveAttribute("href", "https://example.org/");
    await expect(page.getByAltText("Complete project summary photo")).toHaveAttribute("src", image);
    for (let i = 1; i <= 8; i++) await expect(page.getByAltText(`Partner ${i}`, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveAttribute("href", pdf);
    // Actual file bytes/download headers are exercised against Spring Boot in projects-live.spec.ts.
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveAttribute("download", "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `test-results/project-complete-${width}.png`, fullPage: true });
  });
}
test("missing optional fields hide empty facts, images and downloads", async ({ page }) => {
  await page.route("**/api/projects/slug/minimum-project", route => route.fulfill({ json: { title: "Minimum project", description: "Required summary", status: "ON_GOING", startDate: "2026-01-01" } }));
  await page.goto("/projects/minimum-project/");
  await expect(page.getByRole("heading", { name: "Minimum project", exact: true })).toBeVisible();
  await expect(page.getByText("Invalid Date", { exact: true })).toHaveCount(0);
  await expect(page.getByText("End date", { exact: true })).toHaveCount(0);
  for (const name of ["Partners", "Download"]) await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveCount(0);
  await expect(page.getByText("Required summary", { exact: true })).toBeVisible();
});
