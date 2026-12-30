import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page, email: string, password: string) {
  await page.goto("/");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/workspace/i).first()).toBeVisible();
}

test("admin login, dashboard and marks workspace", async ({ page }) => {
  await login(page, "admin@college.test", "Admin@12345");
  await expect(page.locator("header").getByText("ADMIN", { exact: true })).toBeVisible();
  await page.goto("/manage/marks");
  await expect(page.getByRole("heading", { name: "Marks", exact: true })).toBeVisible();
  await expect(page.getByText("Marks management")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.viewport);
  const openNavigation = page.getByRole("button", { name: "Open navigation" });
  if (await openNavigation.isVisible().catch(() => false)) await openNavigation.click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to your portal" })).toBeVisible();
});

test("faculty dashboard and course workspace", async ({ page }) => {
  await login(page, "faculty@college.test", "Faculty@12345");
  await expect(page.locator("header").getByText("FACULTY", { exact: true })).toBeVisible();
  await page.goto("/manage/courses");
  await expect(page.getByRole("heading", { name: "Courses", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create course" })).toBeVisible();
});

test("student dashboard and unauthorized management route", async ({ page }) => {
  await login(page, "student@college.test", "Student@12345");
  await expect(page.locator("header").getByText("STUDENT", { exact: true })).toBeVisible();
  await page.goto("/manage/students");
  await expect(page.getByText(/Management access is restricted|Sign in required/i)).toBeVisible();
});
