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

for (const width of [1920, 1440, 768, 390]) {
  test(`complete project fields and media retain their layout at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    const image = "/api/uploads/images/summary.png", pdf = "/api/uploads/pdf/project.pdf";
    await page.route("**/api/projects/slug/complete-project", route => route.fulfill({ json: {
      title: "Complete project", slug: "complete-project", status: "PAST", startDate: "2026-01-01", endDate: "2026-12-31",
      downloadDescription: "International cooperation strengthens this project.", programme: "Erasmus+", grantValue: 60000, currency: "EUR", countries: "Italy, North Macedonia", keyAction: "Cooperation", actionType: "Partnerships",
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
    await expect(page.getByText("60.000,00 €", { exact: true })).toBeVisible();
    await expect(page.getByText("International cooperation strengthens this project.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveCSS("border-top-style", "solid");
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveCSS("border-top-width", "1px");
    await expect(page.getByText("Media", { exact: true })).toHaveCount(1);
    await expect(page.getByRole("link", { name: "https://example.org", exact: true })).toHaveAttribute("href", "https://example.org/");
    await expect(page.getByAltText("Complete project summary photo")).toHaveAttribute("src", image);
    for (let i = 1; i <= 8; i++) await expect(page.getByAltText(`Partner ${i}`, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveAttribute("href", pdf);
    // Actual file bytes/download headers are exercised against Spring Boot in projects-live.spec.ts.
    await expect(page.getByRole("link", { name: "Download PDF", exact: true })).toHaveAttribute("download", "");
    await expect(page.getByRole("link", { name: "Download PDF", exact: true }).locator("img")).toHaveAttribute("src", "/assets/project-details/arrow-down.svg");
    const downloadButton = page.getByRole("link", { name: "Download PDF", exact: true });
    const buttonBox = await downloadButton.boundingBox();
    const iconBox = await downloadButton.locator("img").boundingBox();
    const downloadHeading = page.getByRole("heading", { name: "Download", exact: true });
    const copyBox = await downloadHeading.locator("..").boundingBox();
    expect(buttonBox!.height).toBeGreaterThanOrEqual(44);
    if (width <= 700) {
      const availableWidth = await downloadButton.evaluate(button => {
        const panel = button.parentElement!;
        const style = getComputedStyle(panel);
        return panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      });
      expect(buttonBox!.width).toBeCloseTo(availableWidth);
      expect(buttonBox!.y).toBeGreaterThanOrEqual(copyBox!.y + copyBox!.height);
    } else {
      expect(buttonBox!.width).toBeLessThanOrEqual(240);
      expect(Math.abs((copyBox!.y + copyBox!.height / 2) - (buttonBox!.y + buttonBox!.height / 2))).toBeLessThan(1);
    }
    if (width > 1100) {
      const downloadPanel = await downloadHeading.locator("../..").boundingBox();
      const partnersPanel = await page.getByRole("heading", { name: "Partners", exact: true }).locator("..").boundingBox();
      expect(downloadPanel!.width).toBeCloseTo(partnersPanel!.width);
      expect(downloadPanel!.height).toBeCloseTo(partnersPanel!.height);
      expect(Math.abs((downloadPanel!.y + downloadPanel!.height / 2) - (buttonBox!.y + buttonBox!.height / 2))).toBeLessThan(1);
    }
    expect(Math.abs((iconBox!.y + iconBox!.height / 2) - (buttonBox!.y + buttonBox!.height / 2))).toBeLessThan(1);
    await downloadButton.focus();
    expect(await downloadButton.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThan(0);
    const downloaded = page.waitForEvent("download");
    await downloadButton.click();
    expect((await downloaded).suggestedFilename()).toBe("project.pdf");
    for (const name of ["Background", "Objectives", "Implementation"]) {
      const square = await page.getByRole("heading", { name, exact: true }).evaluate(element => {
        const style = getComputedStyle(element, "::before");
        return { width: parseFloat(style.width), height: parseFloat(style.height), color: style.backgroundColor, left: style.left, top: style.top };
      });
      expect(square.width).toBeGreaterThanOrEqual(10);
      expect(square.width).toBeLessThanOrEqual(17);
      expect(square.height).toBe(square.width);
      expect(square.color).toBe("rgb(77, 166, 255)");
      expect(square.left).toBe("0px"); expect(square.top).toBe("0px");
    }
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
