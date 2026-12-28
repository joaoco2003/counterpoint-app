import { expect, test, type Page } from "@playwright/test";

/** Fills the opinion step and moves on to choosing the opponent. */
async function enterClearOpinion(page: Page, opinion = "Remote work is better than working in an office.") {
  await page.goto("/debate/new");
  await page.getByLabel("What do you believe?").fill(opinion);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Choose your opponent" })).toBeVisible();
}

async function startDebate(page: Page, opponent = "The Skeptic", level = "Intermediate") {
  await page.getByText(opponent, { exact: true }).click();
  await page.getByText(level, { exact: true }).click();
  await page.getByRole("button", { name: "Start the debate" }).click();
  await expect(page).toHaveURL(/\/debate\/[0-9a-f-]{36}$/);
}

async function argue(page: Page, text: string) {
  const before = await page.getByTestId("opponent-message").count();
  await page.getByLabel("Your argument").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("opponent-message")).toHaveCount(before + 1);
}

test("criterion 1: the landing page works without an account", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Challenge your beliefs");
  await page.getByRole("main").getByRole("link", { name: "Start a debate" }).click();
  await expect(page).toHaveURL(/\/debate\/new$/);
});

test("criteria 2-7: a guest argues back and forth, ends when they choose, and gets a report", async ({ page }) => {
  await enterClearOpinion(page);
  await startDebate(page, "The Devil's Advocate", "Expert");

  await expect(page.getByRole("button", { name: "End debate and review" })).toBeDisabled();
  await argue(page, "Remote work saves people hours of commuting every week.");
  await expect(page.getByTestId("opponent-message").first()).toContainText("Remote work saves people hours");
  await argue(page, "Fair point, but because commuting costs most workers over an hour a day, the gain is real.");
  await argue(page, "Even if some people prefer offices, the data on time saved still holds.");

  await page.getByRole("button", { name: "End debate and review" }).click();
  await expect(page).toHaveURL(/\/report$/);
  await expect(page.getByTestId("overall-score")).toHaveText(/^\d{2,3}$/);
  await expect(page.getByTestId("debate-outcome")).not.toBeEmpty();
  for (const heading of ["Performance breakdown", "What you did well", "Where you struggled", "Missed opportunities"]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await expect(page.getByRole("meter")).toHaveCount(5);
});

test("criterion 3: a vague opinion is sharpened before the debate", async ({ page }) => {
  await page.goto("/debate/new");
  await page.getByLabel("What do you believe?").fill("AI is bad");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Let's sharpen that" })).toBeVisible();
  await page.getByRole("button", { name: "The benefits of AI are overstated." }).click();
  await expect(page.getByText("You'll defend:")).toContainText("The benefits of AI are overstated.");
});

test("topic suggestions fill the opinion", async ({ page }) => {
  await page.goto("/debate/new");
  await page.getByRole("button", { name: "Social media does more harm than good." }).click();
  await expect(page.getByLabel("What do you believe?")).toHaveValue("Social media does more harm than good.");
});

test("the debate survives a refresh", async ({ page }) => {
  await enterClearOpinion(page);
  await startDebate(page);
  await argue(page, "Offices force everyone onto the same schedule for no reason.");
  await page.reload();
  await expect(page.getByTestId("user-message")).toHaveText([
    "Offices force everyone onto the same schedule for no reason.",
  ]);
  await expect(page.getByTestId("opponent-message")).toHaveCount(1);
});

test("the report is generated once and stays the same", async ({ page }) => {
  await enterClearOpinion(page);
  await startDebate(page, "The Fact Checker", "Beginner");
  await argue(page, "Because 40% of workers say they focus better at home.");
  await page.getByRole("button", { name: "End debate and review" }).click();
  const score = await page.getByTestId("overall-score").textContent();
  await page.reload();
  await expect(page.getByTestId("overall-score")).toHaveText(score ?? "");
  // A finished debate can't be reopened for more arguments.
  await page.goto(page.url().replace(/\/report$/, ""));
  await expect(page).toHaveURL(/\/report$/);
});

test("another visitor can't open someone else's debate", async ({ page, browser }) => {
  await enterClearOpinion(page);
  await startDebate(page);
  const url = page.url();

  const stranger = await browser.newContext();
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(url);
  await expect(strangerPage.getByRole("heading", { name: "We couldn't find that" })).toBeVisible();
  await stranger.close();
});
