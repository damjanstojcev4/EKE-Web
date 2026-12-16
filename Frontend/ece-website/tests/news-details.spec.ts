import { test, expect } from "@playwright/test";
import { featuredNews } from "../src/data/news.mock";

test("news links survive refresh and adapt to the viewport", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const details = featuredNews.details!;
  const article = {
    id: 1,
    slug: "fresh-story",
    title: featuredNews.title,
    shortDescription: featuredNews.summary,
    emphasis: details.introduction[1].text,
    category: "OPEN_CALL",
    publishedAt: featuredNews.publishedAt,
    heroUrl: "/api/uploads/news/hungary.webp",
    introduction: details.introduction.map((run) => run.text).join(""),
    contentJson: JSON.stringify([
      ...details.content,
      { type: "markdown", text: "**How to apply**\n\n1. Read the guidelines\n2. Submit the form" },
    ]),
  };
  const rows = [
    article,
    ...Array.from({ length: 13 }, (_, i) => ({
      id: i + 2,
      slug: "story-" + i,
      title: "Healthy Habits Together " + i,
      shortDescription:
        "Our latest curriculum framework targets digital over-reliance among young people. By integrating lifestyle adjustments with critical technology skills.",
      imageUrl: "/api/uploads/news/beyond-screens.png",
    })),
  ];
  await page.route("**/api/uploads/news/*", (route) =>
    route.fulfill({
      path: route.request().url().endsWith("webp")
        ? "public/assets/news-details/hungary.webp"
        : "public/assets/news-page/beyond-screens.png",
    }),
  );
  await page.route("**/api/news/public?*", (route) =>
    route.fulfill({
      json: {
        content: rows,
        totalPages: 1,
        totalElements: rows.length,
        number: 0,
      },
    }),
  );
  await page.route("**/api/news/slug/*", (route) => {
    if (route.request().url().endsWith("/offline"))
      return route.fulfill({ status: 503 });
    const item = rows.find((row) =>
      route
        .request()
        .url()
        .endsWith("/" + row.slug),
    );
    return item
      ? route.fulfill({
          json:
            item === article
              ? item
              : {
                  ...item,
                  imageUrl: null,
                  contentJson: '[null,{"type":"paragraph","text":42}]',
                },
        })
      : route.fulfill({ status: 404 });
  });
  await page.goto("/news/");
  await page.getByRole("link", { name: article.title }).click();
  await expect(
    page.getByRole("heading", { name: "Funding and Perks" }),
  ).toBeVisible();
  await expect(page.locator("strong").filter({ hasText: "How to apply" })).toBeVisible();
  await expect(page.locator("ol li").filter({ hasText: "Read the guidelines" })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: article.title }),
  ).toBeVisible();
  for (const width of [390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("region", { name: "Other news" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect(
      await page
        .locator("main h1")
        .evaluate((el) => el.getBoundingClientRect().right),
    ).toBeLessThanOrEqual(width);
    await expect(page.locator("aside article")).toHaveCount(3);
    await expect(page.locator("aside button")).toHaveCount(0);
    await expect(page.locator("aside article p").last()).toHaveCSS("mask-image", "none");
    if (process.env.NEWS_SCREENSHOTS)
      await page.screenshot({
        path: "../../.tmp/article-" + width + ".png",
        fullPage: true,
      });
  }
  await expect(
    page.getByRole("button", { name: /Other news page/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Other news" }).getByRole("link"),
  ).toHaveCount(10);
  await page
    .getByRole("region", { name: "Other news" })
    .getByRole("link")
    .first()
    .click();
  await expect(page.locator("main h1")).toHaveText(rows[4].title);
  await page.goto(new URL("?slug=offline", page.url()).href);
  await expect(page.locator("main [role=alert]")).toContainText("try again");
  await page.goto(new URL("?slug=not-published", page.url()).href);
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
});
