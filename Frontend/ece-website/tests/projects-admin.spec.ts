import { test, expect, type Page } from "@playwright/test";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);
async function mockProjects(page: Page) {
  let record: Record<string, unknown> | null = null;
  const writes: Record<string, string>[] = [];
  let failSave = false,
    failUpload = false,
    uploadCount = 0;
  await page.route("**/api/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    if (path === "/api/auth/me")
      return route.fulfill({ json: { username: "editor", role: "ADMIN" } });
    if (path === "/api/auth/csrf")
      return route.fulfill({
        json: { token: "test-csrf", headerName: "X-XSRF-TOKEN" },
      });
    if (path.startsWith("/api/uploads/"))
      return route.fulfill({
        contentType: path.endsWith(".pdf") ? "application/pdf" : "image/png",
        body: path.endsWith(".pdf") ? Buffer.from("%PDF-1.4\n%%EOF") : png,
      });
    if (path.startsWith("/api/projects/slug/"))
      return route.fulfill({ json: record });
    if (request.method() === "GET")
      return route.fulfill({
        json: path === "/api/projects/" && record ? [record] : [],
      });
    expect(request.headers()["x-xsrf-token"]).toBe("test-csrf");
    if (path === "/api/projects/media") {
      if (failUpload)
        return route.fulfill({
          status: 400,
          json: { message: "Upload rejected" },
        });
      return route.fulfill({
        json: { url: `/api/uploads/images/logo-${++uploadCount}.png` },
      });
    }
    if (failSave)
      return route.fulfill({
        status: 400,
        json: { message: "File upload failed; please retry" },
      });
    const body = request.postDataBuffer()?.toString() || "",
      fields: Record<string, string> = {};
    for (const match of body.matchAll(
      /name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g,
    ))
      fields[match[1]] = match[2];
    writes.push(fields);
    record = {
      ...record,
      ...fields,
      uuid: "qa-project",
      slug: "qa-project",
      budget: Number(fields.budget || 0),
      partners: [],
      grantValue: fields.grantValue ? Number(fields.grantValue) : null,
      image:
        fields.removeImage === "true"
          ? null
          : body.includes('filename="summary.png"')
            ? "/api/uploads/images/summary.png"
            : record?.image || null,
      pdfUrl:
        fields.removePdf === "true"
          ? null
          : body.includes('filename="project.pdf"')
            ? "/api/uploads/pdf/project.pdf"
            : record?.pdfUrl || null,
      contentJson: JSON.stringify(
        ["Background", "Objectives", "Implementation"].flatMap((name) => [
          { type: "heading", text: name },
          { type: "paragraph", text: [{ text: fields[name.toLowerCase()] }] },
        ]),
      ),
    };
    return route.fulfill({ json: record });
  });
  return {
    writes,
    failSave: (value: boolean) => {
      failSave = value;
    },
    failUpload: (value: boolean) => {
      failUpload = value;
    },
  };
}
async function openProjects(page: Page) {
  await page.goto("/admin/");
  await page
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("button", { name: /^Projects/ })
    .click();
  await page.getByRole("button", { name: "Add project", exact: true }).click();
}
async function required(page: Page) {
  await page.getByLabel("Title *", { exact: true }).fill("Lifecycle project");
  await page.getByLabel("Start date *", { exact: true }).fill("2026-11-01");
  await page
    .getByRole("textbox", { name: "Summary *", exact: true })
    .fill("Project summary");
  for (const name of ["Background", "Objectives", "Implementation"])
    await page.getByLabel(`${name} *`, { exact: true }).fill(`${name} content`);
}

test("imports, previews and saves a Markdown project section", async ({ page }) => {
  const api = await mockProjects(page);
  await openProjects(page);
  await required(page);
  const markdown = "**Project goal**\n\n- First milestone\n- Second milestone";
  await page.getByLabel("Import objectives from a Markdown file").setInputFiles({
    name: "objectives.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(markdown),
  });
  await expect(page.getByLabel("Objectives *", { exact: true })).toHaveValue(markdown);
  await page.getByText("Preview objectives", { exact: true }).click();
  await expect(page.locator("strong").filter({ hasText: "Project goal" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "First milestone" })).toBeVisible();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect.poll(() => api.writes[0]?.objectives.replace(/\r\n/g, "\n")).toBe(markdown);
});

for (const [width, currency] of [[1440, "EUR"], [768, "USD"], [390, "MKD"]] as const) {
  test(`searchable selections, currency and logo layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const api = await mockProjects(page);
    await openProjects(page); await required(page);
    await page.getByLabel("Currency", { exact: true }).selectOption(currency);
    await page.getByLabel("EU Grant", { exact: true }).fill("123,45");
    const country = page.getByRole("textbox", { name: "Countries covered", exact: true });
    const topic = page.getByRole("combobox", { name: "Topics", exact: true });
    await country.fill("North Macedonia, Italy");
    await expect(country).toHaveValue("North Macedonia, Italy");
    await expect(page.getByLabel("EU Grant", { exact: true })).toHaveValue("123,45");
    await page.getByLabel("Download paragraph", { exact: true }).fill("International cooperation strengthens this project.");
    await topic.fill("Youth Employment"); await topic.press("Enter");
    await topic.fill("youth employment"); await topic.press("Enter");
    await expect(page.getByRole("button", { name: "Remove Youth Employment", exact: true })).toHaveCount(1);
    await topic.fill("Education"); await topic.press("Enter");
    await page.getByRole("button", { name: "Remove Education", exact: true }).click();
    await topic.fill("Social Inclusion"); await topic.press("Enter");
    await page.getByLabel("Add partner logos", { exact: true }).setInputFiles(Array.from({ length: 3 }, (_, i) => ({ name: `logo-${i}.png`, mimeType: "image/png", buffer: png })));
    await expect(page.getByText("Partner logos (3/8)", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/project-admin-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Lifecycle project", exact: true })).toBeVisible();
    expect(api.writes[0]).toMatchObject({ currency, grantValue: "123.45", countries: "North Macedonia, Italy", topics: "Youth Employment, Social Inclusion" });
    await page.getByRole("button", { name: "Edit Lifecycle project", exact: true }).click();
    await expect(page.getByLabel("Currency", { exact: true })).toHaveValue(currency);
    await expect(page.getByLabel("Countries covered", { exact: true })).toHaveValue("North Macedonia, Italy");
    await expect(page.getByLabel("Download paragraph", { exact: true })).toHaveValue("International cooperation strengthens this project.");
    await expect(page.getByRole("list", { name: "Selected topics" })).toHaveText("Youth Employment×Social Inclusion×");
    await page.getByRole("button", { name: "Remove Youth Employment", exact: true }).click();
    await topic.fill("youth");
    await expect(page.getByRole("option", { name: "Youth Employment", exact: true })).toBeVisible();
    await topic.press("Enter");
    await expect(page.getByRole("button", { name: "Remove Youth Employment", exact: true })).toBeVisible();
  });
}

test("invalid logo batches are rejected before any upload", async ({ page }) => {
  await mockProjects(page); await openProjects(page);
  let requests = 0;
  page.on("request", request => { if (request.url().endsWith("/projects/media")) requests++; });
  for (const invalid of [{ name: "invalid.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") }, { name: "large.png", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }]) {
    await page.getByLabel("Add partner logos", { exact: true }).setInputFiles([{ name: "valid.png", mimeType: "image/png", buffer: png }, invalid]);
    await expect(page.getByRole("alert").filter({ hasText: "up to 5 MB" })).toBeVisible();
    expect(requests).toBe(0);
  }
});
test("projects create with required fields, reopen, edit optional fields, and preserve failed drafts", async ({
  page,
}) => {
  const api = await mockProjects(page);
  await openProjects(page);
  await expect(
    page.getByLabel("End date", { exact: true }),
  ).not.toHaveAttribute("required");
  await expect(
    page
      .getByRole("combobox", { name: "Status", exact: true })
      .locator("option"),
  ).toHaveText(["Ongoing", "Completed"]);
  await required(page);
  await page
    .getByRole("textbox", { name: "Background *", exact: true })
    .fill("   ");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "required fields" }),
  ).toBeVisible();
  expect(api.writes).toHaveLength(0);
  await page
    .getByRole("textbox", { name: "Background *", exact: true })
    .fill("Background content");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Lifecycle project", exact: true }),
  ).toBeVisible();
  expect(api.writes[0].endDate).toBe("");
  expect(api.writes[0].budget).toBe("0");
  await page
    .getByRole("button", { name: "Edit Lifecycle project", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Background *", exact: true }),
  ).toHaveValue("Background content");
  await expect(
    page.getByRole("textbox", { name: "Summary *", exact: true }),
  ).toHaveValue("Project summary");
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
  await page
    .getByRole("combobox", { name: "Status", exact: true })
    .selectOption("completed");
  await page.getByLabel("End date", { exact: true }).fill("2027-01-01");
  api.failSave(true);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "File upload failed" }),
  ).toBeVisible();
  await expect(page.getByLabel("Programme", { exact: true })).toHaveValue(
    "Erasmus+",
  );
  api.failSave(false);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit Lifecycle project", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Status", exact: true }),
  ).toHaveValue("completed");
  await expect(page.getByLabel("Countries covered", { exact: true })).toHaveValue("Italy, North Macedonia");
  expect(api.writes[1].countries).toBe("Italy, North Macedonia");
  expect(api.writes[1].topics).toBe("Media, Inclusion");
});
test("opening an editor cannot steal focus after the user chooses another field", async ({ page }) => {
  const api = await mockProjects(page);
  await openProjects(page);
  await required(page);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Lifecycle project", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make an impact.", exact: true })).toBeFocused();
  // Hold the next animation frame to reproduce a user selecting a field before
  // a delayed editor-autofocus callback gets a chance to run on a fast CI runner.
  await page.evaluate(() => {
    const original = window.requestAnimationFrame;
    const pending: FrameRequestCallback[] = [];
    window.requestAnimationFrame = callback => { pending.push(callback); return -pending.length; };
    window.addEventListener("release-editor-frame", () => {
      window.requestAnimationFrame = original;
      pending.forEach(callback => callback(performance.now()));
    }, { once: true });
  });
  await page.getByRole("button", { name: "Edit Lifecycle project", exact: true }).click();
  const programme = page.getByLabel("Programme", { exact: true });
  await programme.focus();
  await page.evaluate(() => window.dispatchEvent(new Event("release-editor-frame")));
  await expect(programme).toBeFocused();
  await page.keyboard.insertText("Erasmus+");
  api.failSave(true);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "File upload failed" })).toBeVisible();
  await expect(programme).toHaveValue("Erasmus+");
  await expect(page.getByLabel("Title *", { exact: true })).toHaveValue("Lifecycle project");
});

test("partner controls enforce eight, retain failures, reorder, replace and remove", async ({
  page,
}) => {
  const api = await mockProjects(page);
  await openProjects(page);
  await required(page);
  const files = Array.from({ length: 8 }, (_, i) => ({
    name: `logo-${i}.png`,
    mimeType: "image/png",
    buffer: png,
  }));
  await page
    .getByLabel("Add partner logos", { exact: true })
    .setInputFiles([...files, files[0]]);
  await expect(
    page.getByRole("alert").filter({ hasText: "at most 8" }),
  ).toBeVisible();
  api.failUpload(true);
  await page
    .getByLabel("Add partner logos", { exact: true })
    .setInputFiles(files[0]);
  await expect(
    page.getByRole("alert").filter({ hasText: "Upload rejected" }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Summary *", exact: true }),
  ).toHaveValue("Project summary");
  api.failUpload(false);
  await page
    .getByLabel("Add partner logos", { exact: true })
    .setInputFiles(files);
  await expect(
    page.getByText("Partner logos (8/8)", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Add partner logos", { exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Move logo 1 down", exact: true })
    .click();
  await expect(
    page.getByAltText("Partner logo 1", { exact: true }),
  ).toHaveAttribute("src", "/api/uploads/images/logo-2.png");
  await page
    .getByLabel("Replace partner logo 1", { exact: true })
    .setInputFiles(files[0]);
  await expect(
    page.getByAltText("Partner logo 1", { exact: true }),
  ).toHaveAttribute("src", "/api/uploads/images/logo-9.png");
  await page
    .getByRole("button", { name: "Remove partner logo 8", exact: true })
    .click();
  await expect(page.getByLabel("Add partner logos", { exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit Lifecycle project", exact: true })
    .click();
  await expect(
    page.getByText("Partner logos (7/8)", { exact: true }),
  ).toBeVisible();
  expect(JSON.parse(api.writes[0].partnerMediaJson)[0].url).toBe(
    "/api/uploads/images/logo-9.png",
  );
});
test("image and PDF selections survive save failure and existing attachments can be removed", async ({
  page,
}) => {
  const api = await mockProjects(page);
  await openProjects(page);
  await required(page);
  await page
    .getByLabel(/Summary Photo/)
    .setInputFiles({ name: "summary.png", mimeType: "image/png", buffer: png });
  await page
    .getByLabel(/Project document/)
    .setInputFiles({
      name: "project.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF"),
    });
  await expect(page.getByAltText("Selected cover")).toBeVisible();
  api.failSave(true);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByText("project.pdf", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "File upload failed" })).toBeVisible();
  api.failSave(false);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit Lifecycle project", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "View current document" }),
  ).toHaveAttribute("href", "/api/uploads/pdf/project.pdf");
  await expect(page.getByAltText("Selected cover")).toHaveAttribute(
    "src",
    "/api/uploads/images/summary.png",
  );
  await page
    .getByLabel("Remove current Summary Photo", { exact: true })
    .check();
  await page.getByLabel("Remove current PDF document", { exact: true }).check();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Lifecycle project", exact: true }),
  ).toBeVisible();
  expect(api.writes[1].removeImage).toBe("true");
  expect(api.writes[1].removePdf).toBe("true");
});
