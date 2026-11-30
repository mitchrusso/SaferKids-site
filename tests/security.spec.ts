import { expect, test } from "@playwright/test";

test("pages send hardened browser security headers", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  const csp = headers["content-security-policy"];
  expect(response.ok()).toBeTruthy();
  expect(csp).toContain("script-src-attr 'none'");
  expect(csp.split(";").find((value) => value.trim().startsWith("connect-src"))?.trim()).toBe("connect-src 'self'");
  expect(headers["access-control-allow-origin"]).toBeUndefined();
});

test("contact endpoint rejects foreign browser origins", async ({ request }) => {
  const response = await request.post("/api/contact", {
    headers: { Origin: "https://attacker.example" },
    form: { name: "Test", email: "security@example.com", subject: "Origin", message: "Must be rejected." },
  });
  expect(response.status()).toBe(403);
});

test("first-party analytics proxy and disclosure behavior remain intact", async ({ page, request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("/api/script.js");
  expect(html).toContain("c54121fe864a");

  await page.goto("/");
  const amazon = page.locator('a[href*="amazon.com"]').first();
  await expect(amazon).toHaveAttribute("target", "_blank");
  await expect(amazon).toHaveAttribute("rel", /sponsored/);
});

test("canonical security disclosure is published", async ({ request }) => {
  const response = await request.get("/.well-known/security.txt");
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain("Canonical: https://saferkids.com/.well-known/security.txt");
});
