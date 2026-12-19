import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", viewport: { width: 360, height: 800 } });
test("phone drill and live fallback", async ({ page: p, context }) => {
  const click = (t) => p.getByRole("button", { name: t }).first().click();
  const see = (t) => expect(p.locator("body")).toContainText(t);
  await p.goto("http://localhost:5174");
  await click("Try a frost");
  await see("Cover Chilli next");
  await expect(p.locator(".hero")).toContainText(/Start by4:30/i);
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await click("What if");
  await p.getByLabel("Unused sheets").fill("5");
  await p.getByLabel("Test start").fill("2026-12-17T16:20");
  await click("Preview");
  await see("210 pts");
  await click("Discard changes");
  await see("4 unused");
  const other = await context.newPage();
  const token = await p.evaluate(() => sessionStorage.token);
  await other.addInitScript((t) => (sessionStorage.token = t), token);
  await other.goto(p.url());
  await expect(other.locator("body")).toContainText("Cover Chilli");
  await click("Bed done");
  await see("Cover Brinjal");
  await other.getByText("Sheet torn").click();
  await expect(other.locator("body")).toContainText("Reload latest");
  await other.getByText("Reload latest").click();
  await expect(other.locator("body")).toContainText("Cover Brinjal");
  await p.getByRole("button", { name: "Sheet torn" }).dblclick();
  await see("Cover Cabbage");
  await see("1 unused");
  await p.reload();
  await see("Cover Cabbage");
  await click("Sheet added");
  await see("Cover Brinjal");
  await click("Advance");
  await see("Cover Cabbage");
  await see("only 14 available");
  await click("Reset");
  await click("Plan my");
  await p.getByLabel("crop").fill("Pea");
  await p.getByLabel("stage").fill("Young");
  await p.getByLabel("Value ₹").fill("5000");
  await p.getByLabel("Alert °C").fill("3");
  await p.getByLabel("Crew min").fill("10");
  await click("Preview");
  await click("Confirm");
  await see("Cover Pea");
  await p.route("https://api.open-meteo.com/**", (r) => r.abort());
  await p.getByLabel("latitude").fill("28");
  await p.getByLabel("longitude").fill("77");
  await click("Check forecast");
  await see("Forecast unavailable");
  const now = Math.floor(Date.now() / 1000);
  await p.route("https://api.open-meteo.com/**", (r) =>
    r.fulfill({
      json: {
        hourly: {
          time: [now + 600, now + 4200, now + 7800],
          temperature_2m: [5, 2, 1],
        },
      },
    }),
  );
  await click("Check forecast");
  await see("Forecast alert");
  await see("2°C · Pea Young");
  await see("minimum 1°C");
  await click("Bed done");
  await see("All beds covered");
});

test("record a completed bed after the remaining time runs out", async ({
  page: p,
}) => {
  await p.goto("http://localhost:5174");
  await p.getByText("Plan my nursery").click();
  for (const [label, value] of [
    ["crop", "Pea"],
    ["stage", "Young"],
    ["Value ₹", "5000"],
    ["Crew min", "10"],
    ["Buffer min", "120"],
  ]) {
    await p.getByLabel(label).fill(value);
  }
  await p.getByText("Preview plan").click();
  await p.getByText("Confirm nursery plan").click();
  await expect(p.getByText("No bed fits")).toBeVisible();
  await p.getByText("Finished a different bed?").click();
  await p.getByText("Mark Bed A").click();
  await expect(p.getByText("All beds covered")).toBeVisible();
  await expect(p.locator(".hero")).toContainText("3 unused");
});

test("saved bed editor stays compact and reopens for duration changes", async ({
  page: p,
}) => {
  await p.goto("http://localhost:5174");
  await p.getByText("Try a frost drill").click();
  await p.getByRole("button", { name: /What if/ }).click();
  await expect(p.locator(".bed[open]")).toHaveCount(0);
  for (const width of [320, 360, 375, 600, 601]) {
    await p.setViewportSize({ width, height: 800 });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
  }
  await p.setViewportSize({ width: 360, height: 800 });
  console.log(
    "360px editor height",
    await p.evaluate(() => document.documentElement.scrollHeight),
  );
  await p.getByLabel("Crew size").fill("3");
  await p.getByRole("button", { name: "Preview plan" }).first().click();
  await expect(p.getByLabel("Crew min").first()).toBeVisible();
  for (const [i, minutes] of [25, 15, 15, 10].entries()) {
    const bed = p.locator(".bed").nth(i);
    if (!(await bed.getByLabel("Crew min").isVisible()))
      await bed.locator("summary").click();
    await bed.getByLabel("Crew min").fill(String(minutes));
  }
  await p.getByLabel("Unused sheets").fill("5");
  await p.getByRole("button", { name: "Preview plan" }).first().click();
  await expect(p.locator("#comparison")).toContainText("1 sheet left");
  await p.getByText("Apply changes").click();
  await expect(p.locator(".hero")).toContainText("3 workers");
});
