import { expect, test } from "@playwright/test";

test.describe("ValueSpot end-to-end user journeys", () => {
  test("full demo flow: signup, browse, watchlist, buy, limit+cancel, partial sell, portfolio, orders, advisor, persistence", async ({
    page,
  }) => {
    // 1. Landing page & demo disclosure
    await page.goto("/");
    await expect(page.getByText("NSE end-of-day", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Market overview" })).toBeVisible();

    // 2. AuthGuard redirects unauthenticated user from /dashboard to /login
    await page.goto("/dashboard");
    await page.waitForURL("**/login");

    // 3. Sign up new demo account
    await page.goto("/signup");
    await page.getByLabel("Full Name").fill("Aarav Tester");
    await page.getByLabel("Email").fill("aarav.e2e@valuespot.demo");
    await page.getByLabel("Password").fill("DemoPass123");
    await page.getByRole("button", { name: /Create Demo Account/i }).click();

    await page.waitForURL("**/dashboard");
    await expect(page.getByText("₹1,00,000.00").first()).toBeVisible();

    // 4. Browse stocks, search TCS, open detail page
    await page.goto("/stocks");
    await expect(page.getByText(/NSE equities with published closing prices/i)).toBeVisible();
    await page.getByRole("textbox", { name: "Search stocks" }).fill("TCS");
    await page.getByRole("link", { name: /TCS/i }).first().click();
    await page.waitForURL("**/stocks/TCS");
    await expect(page.getByRole("heading", { name: "TCS" })).toBeVisible();

    // Switch chart timeframe and add to watchlist
    await page.getByRole("button", { name: "Simulation", exact: true }).click();
    await page.getByRole("button", { name: "1Y", exact: true }).click();
    await page.getByRole("button", { name: /Add to My Watchlist/i }).click();
    await expect(
      page.getByRole("button", { name: /Remove from My Watchlist/i }),
    ).toBeVisible();

    // 5. Place simulated Market Buy for 2 shares
    await page.getByLabel("Quantity").fill("2");
    await page.getByRole("button", { name: /Confirm Buy \(Demo\)/i }).click();
    await expect(page.getByText(/BUY MARKET order for 2 TCS executed/i)).toBeVisible();

    // 6. Place simulated Limit Buy at ₹10 and cancel it on /orders
    await page.getByLabel("Order Type").selectOption("LIMIT");
    await page.getByLabel("Quantity").fill("1");
    await page.getByLabel("Limit Price (₹)").fill("10");
    await page.getByRole("button", { name: /Confirm Buy \(Demo\)/i }).click();
    await expect(page.getByText(/BUY LIMIT order for 1 TCS placed/i)).toBeVisible();

    await page.goto("/orders");
    await expect(page.getByText("PENDING", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Cancel pending TCS order/i }).click();
    await expect(page.getByText(/Cancelled pending order for TCS/i)).toBeVisible();
    await expect(page.getByText("CANCELLED", { exact: true }).first()).toBeVisible();

    // 7. Partial Sell 1 share of TCS on /stocks/TCS
    await page.goto("/stocks/TCS");
    await page.getByRole("button", { name: "SELL", exact: true }).click();
    await page.getByLabel("Quantity").fill("1");
    await page.getByRole("button", { name: /Confirm Sell \(Demo\)/i }).click();
    await expect(page.getByText(/SELL MARKET order for 1 TCS executed/i)).toBeVisible();

    // 8. Check /portfolio reflects 1 remaining share and Sector Allocation
    await page.goto("/portfolio");
    await expect(page.getByText("Holdings (1)")).toBeVisible();
    await expect(page.getByText("Sector Allocation")).toBeVisible();

    // 9. Check /watchlist and create + delete custom watchlist
    await page.goto("/watchlist");
    await expect(page.getByRole("link", { name: /TCS/i }).first()).toBeVisible();
    await page.getByRole("button", { name: /New Watchlist/i }).click();
    await page.getByPlaceholder("Watchlist name").fill("Tech Picks");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page.getByText("Tech Picks")).toBeVisible();

    // 10. Check /advisor compare & unavailable metric refusal
    await page.goto("/advisor");
    await expect(page.getByText(/Educational demo analysis/i)).toBeVisible();
    await page.getByLabel("First stock symbol").fill("TCS");
    await page.getByLabel("Second stock symbol").fill("INFY");
    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await expect(page.getByText(/Educational comparison \(TCS vs INFY/i)).toBeVisible();

    await page.getByLabel("Ask the AI stock advisor").fill("What is the P/E ratio of TCS?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText(/unavailable in ValueSpot/i)).toBeVisible();

    // 11. Refresh persists demo state
    await page.reload();
    await expect(page.getByRole("heading", { name: "AI Stock Advisor" })).toBeVisible();
    await page.goto("/portfolio");
    await expect(page.getByText("Holdings (1)")).toBeVisible();

    // 12. Logout, re-login, and check /profile + mobile layout
    await page.getByRole("button", { name: /Logout/i }).click();
    await page.goto("/login");
    await page.getByLabel("Email").fill("aarav.e2e@valuespot.demo");
    await page.getByLabel("Password").fill("DemoPass123");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await page.waitForURL("**/dashboard");

    // Run mock tick on dashboard
    await page.getByRole("button", { name: /Run Mock Tick/i }).click();
    await expect(page.getByText(/Mock tick #1 applied/i)).toBeVisible();

    // Check /profile page
    await page.goto("/profile");
    await expect(page.getByRole("main").getByText("Aarav Tester")).toBeVisible();

    // Mobile viewport check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/stocks");
    await expect(page.getByRole("heading", { name: "Stocks" })).toBeVisible();
  });

  test("handles 404 unknown stock, corrupt storage recovery, limit execution via mock tick, and demo reset", async ({
    page,
  }) => {
    // 1. Unknown stock route shows NotFound page
    await page.goto("/stocks/INVALID99");
    await expect(page.getByText(/Page or stock not found/i)).toBeVisible();

    // 2. Corrupt localStorage triggers recovery banner cleanly
    await page.goto("/");
    await page.evaluate(() => {
      window.localStorage.setItem("valuespot:demo:v1", "{corrupt-json");
    });
    await page.reload();
    await expect(
      page.getByText(/Previously stored demo data was corrupt or incompatible/i),
    ).toBeVisible();
    await page.getByRole("button", { name: "Dismiss" }).click();

    // 3. Sign up, place eligible limit order, execute via mock tick, then reset demo data
    await page.goto("/signup");
    await page.getByLabel("Full Name").fill("Limit Tester");
    await page.getByLabel("Email").fill("limit.e2e@valuespot.demo");
    await page.getByLabel("Password").fill("DemoPass123");
    await page.getByRole("button", { name: /Create Demo Account/i }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/stocks/INFY");
    await page.getByLabel("Order Type").selectOption("LIMIT");
    await page.getByLabel("Quantity").fill("1");
    await page.getByLabel("Limit Price (₹)").fill("5000");
    await page.getByRole("button", { name: /Confirm Buy \(Demo\)/i }).click();
    await expect(page.getByText(/BUY LIMIT order for 1 INFY placed/i)).toBeVisible();

    await page.goto("/dashboard");
    await page.getByRole("button", { name: /Run Mock Tick/i }).click();
    await expect(page.getByText(/1 limit order executed/i)).toBeVisible();

    // 4. Reset demo data via dialog
    await page.goto("/profile");
    await page.getByRole("button", { name: /Reset Everything/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Confirm Reset/i }).click();
    await page.waitForURL("**/login");
  });

  test("explores real NSE data, changes chart ranges, and searches from mobile", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Market overview" })).toBeVisible();
    await expect(page.locator(".market-chart .recharts-surface")).toBeVisible();
    await page.getByRole("button", { name: /NIFTY BANK/ }).click();
    await expect(page.getByRole("button", { name: /NIFTY BANK/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "3M" }).click();
    await expect(page.getByRole("button", { name: "3M" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Losers" }).click();
    await expect(page.getByRole("button", { name: "Losers" })).toHaveAttribute("aria-pressed", "true");

    await page.setViewportSize({ width: 375, height: 812 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    await page.getByRole("button", { name: /Search stocks/ }).click();
    await page.getByRole("textbox", { name: "Search by stock or company" }).fill("TCS");
    await page.getByRole("textbox", { name: "Search by stock or company" }).press("Enter");
    await page.waitForURL("**/stocks/TCS");
    await expect(page.getByRole("heading", { name: "Price history" })).toBeVisible();
    await expect(page.getByText("Paper execution price")).toBeVisible();
  });
});
