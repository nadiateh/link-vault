import { expect, test } from "@playwright/test";
import { adminToken, createLink, removeLink, uniqueSlug } from "./helpers";

test("the page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Link Vault");
  await expect(page.getByRole("heading", { name: "Link Vault" })).toBeVisible();
});

test("a wrong token is rejected", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Admin token").fill("this-is-not-the-token");
  await page.getByRole("button", { name: "Unlock and load my links" }).click();
  await expect(page.getByText("Wrong token.")).toBeVisible();
});

test("a saved link appears in the list straight away", async ({ page, request }) => {
  const slug = uniqueSlug();
  await page.goto("/");
  await page.getByLabel("Admin token").fill(adminToken());
  await page.getByLabel("Short name").fill(slug);
  await page.getByLabel("Long address").fill("https://example.com/");
  await page.getByRole("button", { name: "Save link" }).click();

  await expect(page.getByText("Saved!")).toBeVisible();
  await expect(page.getByRole("link", { name: `localhost:8787/${slug}` })).toBeVisible();

  // Clean up so the test leaves nothing behind.
  const cleanup = await request.delete(`/links/${slug}`, {
    headers: { Authorization: `Bearer ${adminToken()}` },
  });
  expect(cleanup.status()).toBe(204);
});

test("a link can be deleted from the page", async ({ page, request }) => {
  const slug = uniqueSlug();
  await createLink(request, slug, "https://example.com/");

  await page.goto("/");
  await page.getByLabel("Admin token").fill(adminToken());
  await page.getByRole("button", { name: "Unlock and load my links" }).click();

  const row = page.getByRole("listitem").filter({ hasText: slug });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Delete" }).click();

  await expect(page.getByText(`Deleted ${slug}.`)).toBeVisible();
  await expect(row).toHaveCount(0);

  const after = await request.get(`/${slug}`, { maxRedirects: 0 });
  expect(after.status()).toBe(404);
});

test("a short link redirects to its target", async ({ request }) => {
  const slug = uniqueSlug();
  await createLink(request, slug, "https://example.com/");
  try {
    const response = await request.get(`/${slug}`, { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers()["location"]).toBe("https://example.com/");
  } finally {
    await removeLink(request, slug);
  }
});