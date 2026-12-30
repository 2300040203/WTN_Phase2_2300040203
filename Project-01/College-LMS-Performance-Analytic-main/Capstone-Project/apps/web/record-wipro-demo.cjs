const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: {
      dir: "C:/Users/eswar/.copilot/session-state/a7bd2289-9221-43a7-be0d-ed059bc4134c/wipro-video",
      size: { width: 1440, height: 900 }
    }
  });
  const page = await context.newPage();
  await page.goto("http://localhost:3000/");
  await page.getByLabel("Email address").fill("admin@college.test");
  await page.getByLabel("Password").fill("Admin@12345");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("ADMIN", { exact: true }).first().waitFor();
  await page.waitForTimeout(1500);
  await page.goto("http://localhost:3000/manage/marks");
  await page.getByText("Marks management").waitFor();
  await page.waitForTimeout(1800);
  await page.goto("http://localhost:3000/manage/courses");
  await page.getByRole("heading", { name: "Courses", exact: true }).waitFor();
  await page.waitForTimeout(1800);
  await page.goto("http://localhost:3000/");
  await page.evaluate(() => sessionStorage.removeItem("college-lms-token"));
  await page.goto("http://localhost:3000/");
  await page.getByRole("heading", { name: "Sign in to your portal" }).waitFor();
  await context.close();
  await browser.close();
})().catch(error => {
  console.error(error.message);
  process.exit(1);
});
