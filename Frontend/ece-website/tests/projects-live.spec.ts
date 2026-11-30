import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

// Opt in only against a disposable, loopback backend with an in-memory database.
test("real Admin to Spring Boot to public details lifecycle", async ({
  page,
}) => {
  test.skip(
    process.env.PROJECTS_LIVE_QA !== "1",
    "Requires isolated local Spring Boot and API_PROXY_TARGET",
  );
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
    "base64",
  );
  const file = (name: string) => ({ name, mimeType: "image/png", buffer: png });
  await page.goto("/login/");
  await page
    .getByLabel("Username", { exact: true })
    .fill(process.env.PROJECTS_QA_USERNAME!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.PROJECTS_QA_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/$/);
  const projects = () =>
    page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("button", { name: /^Projects/ })
      .click();
  await projects();
  await page.getByRole("button", { name: "Add project", exact: true }).click();
  await page.getByLabel("Title *", { exact: true }).fill("Live QA project");
  await page.getByLabel("Start date *", { exact: true }).fill("2026-11-01");
  await page
    .getByRole("textbox", { name: "Summary *", exact: true })
    .fill("Live persisted summary");
  for (const key of ["Background", "Objectives", "Implementation"])
    await page
      .getByLabel(`${key} *`, { exact: true })
      .fill(`${key} persisted text`);
  const save = () =>
    page.getByRole("button", { name: "Save changes", exact: true }).click();
  await save();
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  let records = await (await page.request.get("/api/projects/")).json();
  const uuid = records[0].uuid,
    slug = records[0].slug;
  expect(records[0].endDate).toBeNull();
  const edit = () =>
    page
      .getByRole("button", { name: "Edit Live QA project", exact: true })
      .click();
  await edit();
  await expect(
    page.getByRole("textbox", { name: "Background *", exact: true }),
  ).toHaveValue("Background persisted text");
  await page.getByLabel("Programme", { exact: true }).fill("Erasmus+");
  await page.getByLabel("EU Grant", { exact: true }).fill("60.000,25");
  await page.getByLabel("Currency", { exact: true }).selectOption("EUR");
  await page.getByLabel("Countries covered", { exact: true }).fill("Italy, North Macedonia");
  for (const [label, items] of [["Topics", ["Media", "Inclusion"]]] as const) {
    for (const item of items) {
      await page.getByRole("combobox", { name: label, exact: true }).fill(item);
      await page.getByRole("combobox", { name: label, exact: true }).press("Enter");
    }
  }
  await page.getByLabel("Key Action", { exact: true }).fill("Cooperation");
  await page.getByLabel("Action Type", { exact: true }).fill("Partnerships");
  await page.getByLabel("Website", { exact: true }).fill("https://example.org");
  await page.getByLabel("End date", { exact: true }).fill("2027-01-01");
  await page
    .getByRole("combobox", { name: "Status", exact: true })
    .selectOption("completed");
  await page
    .locator("label")
    .filter({ hasText: /^Summary Photo/ })
    .locator('input[type="file"]')
    .setInputFiles(file("summary.png"));
  await page
    .getByLabel(/Project documentPDF|Project document PDF/)
    .setInputFiles({
      name: "project.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF"),
    });
  await page
    .getByLabel("Add partner logos", { exact: true })
    .setInputFiles(
      Array.from({ length: 8 }, (_, i) => file(`partner-${i}.png`)),
    );
  await expect(
    page.getByText("Partner logos (8/8)", { exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "test-results/project-admin-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await save();
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  records = await (await page.request.get(`/api/projects/get/${uuid}`)).json();
  expect(records.status).toBe("PAST");
  expect(records.countries).toBe("Italy, North Macedonia");
  expect(JSON.parse(records.partnerMediaJson)).toHaveLength(8);
  expect(records.grantValue).toBe(60000.25);
  await page.goto(`/projects/${slug}/`);
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
  for (const name of ["Background", "Objectives", "Implementation"]) {
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(`${name} persisted text`, { exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByText("Live persisted summary", { exact: true }),
  ).toBeVisible();
  const summary = page.getByAltText("Live QA project summary photo", {
    exact: true,
  });
  await expect(summary).toBeVisible();
  expect(
    await summary.evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
  const logos = page.locator('img[src*="/api/uploads/images/"]');
  await expect(logos).toHaveCount(9);
  for (const image of await logos.all())
    expect(
      await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF", exact: true }).click();
  const attachment = await download;
  expect(attachment.suggestedFilename()).toMatch(/\.pdf$/);
  expect((await readFile((await attachment.path())!)).toString()).toContain(
    "%PDF-1.4",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/project-live-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/project-live-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/");
  await projects();
  await edit();
  await expect(page.getByRole("list", { name: "Selected topics" })).toHaveText("Media×Inclusion×");
  await expect(
    page.getByRole("link", { name: "View current document" }),
  ).toHaveAttribute("href", records.pdfUrl);
  const previous = records;
  await page
    .locator("label")
    .filter({ hasText: /^Summary Photo/ })
    .locator('input[type="file"]')
    .setInputFiles(file("replacement.png"));
  await page
    .locator("label")
    .filter({ hasText: /^Project document/ })
    .locator('input[type="file"]')
    .setInputFiles({
      name: "replacement.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\nReplacement document\n%%EOF"),
    });
  await page
    .getByLabel("Replace partner logo 1", { exact: true })
    .setInputFiles(file("replacement-partner.png"));
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Move logo 1 down", exact: true })
    .click();
  await save();
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  records = await (await page.request.get(`/api/projects/get/${uuid}`)).json();
  expect(records.image).not.toBe(previous.image);
  expect(records.pdfUrl).not.toBe(previous.pdfUrl);
  expect(JSON.parse(records.partnerMediaJson)[1].url).not.toBe(
    JSON.parse(previous.partnerMediaJson)[0].url,
  );
  expect(await (await page.request.get(records.pdfUrl)).text()).toContain(
    "Replacement document",
  );
  await edit();
  await page.getByLabel("Remove current PDF document", { exact: true }).check();
  await page
    .getByLabel("Remove current Summary Photo", { exact: true })
    .check();
  for (let n = 8; n >= 1; n--)
    await page
      .getByRole("button", { name: `Remove partner logo ${n}`, exact: true })
      .click();
  await page.getByLabel("End date", { exact: true }).fill("");
  await save();
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  await page.goto(`/projects/${slug}/`);
  await expect(
    page.getByRole("heading", { name: "Live QA project", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Download", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Partners", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("End date", { exact: true })).toHaveCount(0);
  const csrf = await (await page.request.get("/api/auth/csrf")).json();
  expect(
    (
      await page.request.delete(`/api/projects/${uuid}`, {
        headers: { "X-XSRF-TOKEN": csrf.token },
      })
    ).ok(),
  ).toBe(true);
});
