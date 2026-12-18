import { expect, test } from "@playwright/test";

const pages = [
  ["/", { "Download our PIF": "partner-information-2027" }],
  ["/contact/", { "Download our PIF": "partner-information-2027" }],
  ["/about/", {
    "Statute": "statute-mk-en",
    "Financial Reports": "financial-report-2025-en",
    "Annual Reports": "annual-report-2025-en",
  }],
] as const;

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`public document links serve PDFs at ${viewport.width}px`, async ({ page, request }) => {
    await page.setViewportSize(viewport);
    for (const [route, documents] of pages) {
      await page.goto(route);
      for (const [label, name] of Object.entries(documents)) {
        const href = `/documents/eke-bitola-${name}.pdf`;
        const link = page.getByRole("link", { name: label, exact: true });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute("href", href);
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", "noopener noreferrer");
        const response = await request.get(href);
        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toMatch(/^application\/pdf\b/);
        expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
      }
    }
    await expect(page.getByRole("button", { name: "Policies — download unavailable" })).toBeDisabled();
  });
}
