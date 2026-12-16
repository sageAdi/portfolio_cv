import { test, expect } from "@playwright/test";

const FORMSPREE = "https://formspree.io/f/xlewleod";

test.describe("contact section", () => {
  test.beforeEach(async ({ page }) => {
    // Never let a test reach Formspree.
    await page.route("https://formspree.io/**", (route) => route.abort());
    await page.goto("/");
  });

  test("is reachable at #contact and says Aditya is available for freelance work", async ({ page }) => {
    const contact = page.locator("section#contact");
    await expect(contact.getByRole("heading", { name: "Get In Touch" })).toBeVisible();
    await expect(contact).toContainText(/available for freelance/i);
  });

  test("form posts name, email and message to Formspree", async ({ page }) => {
    const form = page.locator("#contact form");
    await expect(form).toHaveAttribute("action", FORMSPREE);
    await expect(form).toHaveAttribute("method", /^post$/i);

    const name = form.getByLabel("Name");
    const email = form.getByLabel("Email");
    const message = form.getByLabel("Message");

    await expect(name).toHaveAttribute("name", "name");
    await expect(email).toHaveAttribute("name", "email");
    await expect(email).toHaveAttribute("type", "email");
    await expect(message).toHaveAttribute("name", "message");
    for (const field of [name, email, message]) {
      await expect(field).toBeVisible();
      await expect(field).toHaveAttribute("required", "");
    }
    await expect(form.getByRole("button", { name: /send/i })).toBeVisible();
  });

  test("an empty form is blocked by the browser and nothing is sent", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (req) => {
      if (req.url().startsWith("https://formspree.io")) requests.push(req.url());
    });
    await page.locator("#contact form").getByRole("button", { name: /send/i }).click();
    await expect(page.locator("#contact form").getByLabel("Name")).toBeFocused();
    expect(requests).toEqual([]);
  });
});
