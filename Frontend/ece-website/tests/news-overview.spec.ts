import { test, expect, type Page } from "@playwright/test";

const widths = [320, 390, 576, 768, 1024, 1440, 1920];
const story = (id: number) => ({
  id,
  title: "Community workshop " + id,
  slug: "workshop-" + id,
  shortDescription: "Young people from Bitola share their experiences.",
  imageUrl: "/api/uploads/news/workshop.png",
  category: "LATEST_NEWS",
  publishedAt: new Date(Date.UTC(2026, 0, id)).toISOString(),
  placement: "LATEST",
  relatedIds: "",
  mediaUrl: "",
  mediaKind: "",
});
const audio = {
  ...story(20),
  placement: "MEDIA",
  mediaKind: "AUDIO",
  mediaUrl: "https://example.org/listen?episode=2",
};
const video = {
  ...story(19),
  placement: "MEDIA",
  mediaKind: "VIDEO",
  mediaUrl: "https://example.org/watch",
};
const articles = Array.from({ length: 16 }, (_, i) => story(16 - i));

async function feed(page: Page, rows: ReturnType<typeof story>[]) {
  await page.route("**/api/uploads/news/*", (r) =>
    r.fulfill({ path: "public/assets/news-page/beyond-screens.png" }),
  );
  await page.route("**/api/news/public?*", (r) => {
    const number = Number(new URL(r.request().url()).searchParams.get("page"));
    return r.fulfill({
      json: {
        content: rows.slice(number * 5, number * 5 + 5),
        number,
        totalPages: Math.ceil(rows.length / 5),
      },
    });
  });
  await page.route("**/api/news/slug/*", (r) =>
    r.fulfill({
      json: rows.find((a) =>
        r
          .request()
          .url()
          .endsWith("/" + a.slug),
      ),
    }),
  );
}

test("Latest follows public feed changes and fills vacancies", async ({
  page,
}) => {
  const rows = articles.slice(1, 6);
  await feed(page, rows);
  const check = async () => {
    await page.goto("/news/");
    await expect(page.locator("main article h2")).toHaveText(
      rows.slice(0, 4).map((a) => a.title),
    );
  };
  await check();
  rows[2] = { ...rows[2], title: "Edited in place" };
  await check();
  rows.unshift(story(16));
  await check();
  rows.splice(1, 1);
  await check();
  rows.splice(3);
  await check();
  rows.splice(0);
  await page.goto("/news/");
  await expect(page.getByText("No published news yet.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Audio & Video" })).toHaveCount(
    0,
  );
});

test("media uses safe external destinations and leaves four article slots", async ({
  page,
}) => {
  await feed(page, [
    audio,
    { ...video, imageUrl: "" },
    { ...audio, id: 22, mediaUrl: "javascript:invalid" },
    { ...video, id: 23, mediaKind: "" },
    { ...story(18), placement: "BIG_STORY" },
    ...articles,
  ]);
  await page
    .context()
    .route("https://example.org/**", (r) =>
      r.fulfill({ body: "Local destination" }),
    );
  await page.goto("/news/");
  await expect(page.locator("main article h2")).toHaveText(
    articles.slice(0, 4).map((a) => a.title),
  );
  const links = page.locator(
    'section[aria-label="Latest news and open calls"] + section[aria-label="Audio & Video"] a',
  );
  await expect(links).toHaveCount(2);
  for (const [i, item] of [audio, video].entries()) {
    await expect(links.nth(i)).toHaveAttribute("rel", "noopener noreferrer");
    await expect(links.nth(i)).toHaveAttribute("href", item.mediaUrl);
    const opened = page.waitForEvent("popup");
    await links.nth(i).click();
    const popup = await opened;
    await expect(popup).toHaveURL(item.mediaUrl);
    await popup.close();
  }
});

test("overview and details fit all widths, ordered related cards and sharing", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const lead = {
    ...story(17),
    title: "Art & music #17 — Битола",
    relatedIds: "1,17,14,16,15",
  };
  await feed(page, [
    audio,
    video,
    lead,
    { ...articles[0], placement: "FEATURED" },
    ...articles.slice(1),
  ]);
  await page.goto("/news/");
  const read = page.getByRole("link", { name: "Read more", exact: true });
  await expect(read).toHaveCount(4);
  const capture = async (view: string, width: number) => {
    await page.evaluate(async () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      await document.fonts.ready;
      await Promise.all(
        Array.from(
          document.querySelectorAll<HTMLImageElement>("main img"),
          (img) => img.decode(),
        ),
      );
    });
    const bounds = () =>
      page
        .locator(
          "main article, main aside, main nav a, main section[aria-label] a",
        )
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return [x, y, width, height];
          }),
        );
    const settled = await bounds();
    for (const [x, , w] of settled) {
      expect(x).toBeGreaterThanOrEqual(-1);
      expect(x + w).toBeLessThanOrEqual(width + 1);
    }
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    expect(await bounds()).toEqual(settled);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(
      page.getByRole("button", { name: /Other news page|^(Next|Previous)$/ }),
    ).toHaveCount(0);
    if (process.env.NEWS_REMEDIATION_SCREENSHOTS)
      await page.screenshot({
        path: "../../docs/news-remediation/" + view + width + ".jpg",
        quality: 78,
        fullPage: true,
      });
  };
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const a of await read.all()) {
      await expect(a).toBeVisible();
      const icon = a.locator('img[src="/assets/vector12.svg"]');
      await expect(icon).toBeVisible();
      expect(
        await icon.evaluate((e: HTMLImageElement) => e.naturalWidth),
      ).toBeGreaterThan(0);
      expect(
        await a.evaluate((e) => {
          const r = e.getBoundingClientRect(),
            c = e.closest("article")!.getBoundingClientRect(),
            i = e.querySelector("img")!.getBoundingClientRect();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            r.right <= c.right + 1 &&
            r.bottom <= c.bottom + 1 &&
            i.right <= innerWidth &&
            e.scrollWidth <= e.clientWidth + 1
          );
        }),
      ).toBe(true);
    }
    await read.first().hover();
    await expect(read.first()).toHaveCSS("color", "rgb(77, 166, 255)");
    await capture("overview", width);
  }
  await context.route("https://**/*", (r) =>
    r.fulfill({ body: "Intercepted share destination" }),
  );
  await read.first().click();
  await expect(page.locator("main h1")).toHaveText(lead.title);
  await expect(page.locator("aside h2")).toHaveText(
    [16, 15, 14, 1].map((i) => story(i).title),
  );
  const other = page
    .getByRole("region", { name: "Other news" })
    .getByRole("link");
  await expect(other).toHaveText(articles.slice(3, -1).map((a) => a.title));
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const nav = page.getByRole("navigation", { name: "Share this article" });
    await expect(nav.locator("a")).toHaveCount(6);
    for (const a of await nav.locator("a").all()) {
      await expect(a).toBeVisible();
      const url = new URL((await a.getAttribute("href"))!);
      if (url.protocol === "mailto:") {
        expect(url.searchParams.get("subject")).toBe(lead.title);
        expect(url.searchParams.get("body")).toBe(
          lead.title + "\n" + page.url(),
        );
      } else if (width === 390 || width === 1440) {
        expect([
          "www.facebook.com/sharer/sharer.php",
          "www.linkedin.com/sharing/share-offsite/",
          "twitter.com/intent/tweet",
          "wa.me/",
          "www.pinterest.com/pin/create/button/",
        ]).toContain(url.hostname + url.pathname);
        const popup = page.waitForEvent("popup");
        await a.click();
        const opened = await popup;
        await expect(opened).toHaveURL(url.href);
        await opened.close();
      }
      expect(
        [...url.searchParams.values()].some((v) => v.includes(page.url())),
      ).toBe(true);
      if (!["www.facebook.com", "www.linkedin.com"].includes(url.hostname))
        expect(
          [...url.searchParams.values()].some((v) => v.includes(lead.title)),
        ).toBe(true);
    }
    await nav.getByLabel("Copy article link").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      page.url(),
    );
    await capture("details", width);
  }
  await page.locator("aside h2 a").first().click();
  await expect(page.locator("main h1")).toHaveText(story(16).title);
  expect(errors).toEqual([]);
});
