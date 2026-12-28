import { expect, test } from "@playwright/test";

test.describe("Pages", () => {
  test("lists the works and opens one in the same panel", async ({ page }) => {
    await page.goto("/works");
    const panel = page.getByRole("dialog", { name: "~/works" });
    await expect(panel.getByRole("heading", { level: 1, name: "Works" })).toBeVisible();
    await expect(panel.getByText("Products and apps I've built.")).toBeVisible();
    await expect(panel.locator('a[href^="/works/"]')).toHaveCount(3);

    await panel.getByRole("link", { name: /PesaRecon/ }).click();
    const detail = page.getByRole("dialog", { name: "~/works/pesarecon" });
    await expect(detail.getByRole("heading", { level: 1, name: "PesaRecon" })).toBeVisible();
    await expect(detail.getByText("2026")).toBeVisible();
    await expect(detail.getByRole("link", { name: "Works", exact: false }).first()).toHaveAttribute(
      "href",
      "/works",
    );
  });

  test("shows a work's facts", async ({ page }) => {
    await page.goto("/works/pesarecon");
    const panel = page.getByRole("dialog");
    await expect(panel.getByText("M-Pesa reconciliation for Kenyan businesses")).toBeVisible();
    await expect(panel.getByRole("link", { name: "https://pesarecon.com" })).toBeVisible();
  });

  test("shows the About page photo and contact details", async ({ page }) => {
    await page.goto("/about");
    const panel = page.getByRole("dialog", { name: "~/about" });
    await expect(panel.getByRole("heading", { level: 1, name: "Johnson Mwakazi" })).toBeVisible();
    await expect(panel.locator('img[src="/images/avatar.webp"]')).toBeVisible();
    await expect(panel.getByRole("link", { name: "johnsonmwakazi08@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:johnsonmwakazi08@gmail.com",
    );
  });

  test("opens Uses and Contact in the panel", async ({ page }) => {
    await page.goto("/uses");
    await expect(
      page.getByRole("dialog", { name: "~/uses" }).getByRole("heading", { name: "Uses" }),
    ).toBeVisible();
    await page.goto("/contact");
    await expect(
      page.getByRole("dialog", { name: "~/contact" }).getByRole("heading", { name: "Contact" }),
    ).toBeVisible();
  });
});
