/**
 * Post-deploy checks of the interface on production (paperclip-fleet#878).
 *
 * Read-only, with the test account of the operator (QA_TEST_LOGIN,
 * QA_TEST_PASSWORD): nothing is sent, no account is added. Each check fails
 * on its own step, on an API call answered 5xx, or on an uncaught error of
 * the page, or on the same API call repeated in a loop. The title of each
 * test names the check of the issue opened when it fails, and closed when it
 * passes again (.github/scripts/post_deploy_report.py). Serial: a check that
 * fails stops the next ones, so the known bug of the catalogue comes last.
 *
 * Never networkidle (paperclip-fleet#882): on /mail it did not come in 60 s
 * after the deploys of #1253 and #1255, its element shown, and the check
 * "mail" ran out of time. Each page is watched for OBSERVE_MS once its
 * element is there.
 */
import { expect, test, type Page } from "@playwright/test";

const LOGIN = process.env.QA_TEST_LOGIN ?? "";
const PASSWORD = process.env.QA_TEST_PASSWORD ?? "";

test.describe.configure({ mode: "serial" });

/** How long a page is watched once its element is there. */
const OBSERVE_MS = 5_000;
/** The same API call more often than this in OBSERVE_MS: a loop. */
const LOOP_CALLS = 10;

let page: Page;
const problems: string[] = [];
const calls = new Map<string, number>();
/** The API calls answered 4xx since the last check: no problem alone, but
 * named when the element of a page does not come (misfits-web#1325). */
const refused = new Set<string>();
/** The session across the checks, in order (misfits-web#1325: on /compose,
 * POST /api/auth/refresh answered 401 and the page went to /login): each
 * answer of /api/auth/*, and each other API call answered 401, with the
 * check it came in, its status, the code of the error of the API when it is
 * one (AUTH_REQUIRED: no refresh token; AUTH_INVALID: a token unknown), never
 * a body, and whether another refresh was in flight. */
const session: string[] = [];
const SESSION_SHOWN = 12;
const ERROR_CODE = /^[A-Z][A-Z_]{2,39}$/;
let check = "start";
let refreshing = 0;

/** The API calls answered 5xx, the uncaught errors and the API calls made
 * since the last check. */
function watch(target: Page): void {
  target.on("pageerror", (error) => problems.push(`uncaught error: ${error.name}: ${error.message.slice(0, 200)}`));
  const alongside = new WeakMap<object, number>();
  target.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/refresh") {
      alongside.set(request, refreshing);
      refreshing += 1;
    }
    if (url.pathname.startsWith("/api/")) {
      const call = `${request.method()} ${url.pathname}`;
      calls.set(call, (calls.get(call) ?? 0) + 1);
    }
  });
  const settled = (request: object) => {
    if (alongside.has(request)) refreshing = Math.max(0, refreshing - 1);
  };
  target.on("requestfinished", settled);
  target.on("requestfailed", settled);
  target.on("response", async (response) => {
    const url = new URL(response.url());
    const status = response.status();
    if (url.pathname.startsWith("/api/auth/") || (url.pathname.startsWith("/api/") && status === 401)) {
      const at = check;
      const others = alongside.get(response.request()) ?? 0;
      let code = "";
      if (status >= 400) {
        const body = await response.json().catch(() => null);
        const found = body && typeof body === "object" ? (body as { code?: unknown }).code : undefined;
        code = typeof found === "string" && ERROR_CODE.test(found) ? ` ${found}` : "";
      }
      session.push(`[${at}] ${response.request().method()} ${url.pathname.replace(/^\/api\//, "")} ${status}${code}`
        + (others ? ` (${others} other refresh in flight)` : ""));
    }
    if (url.pathname.startsWith("/api/") && response.status() >= 500) {
      problems.push(`${response.request().method()} ${url.pathname} answered ${response.status()}`);
    } else if (url.pathname.startsWith("/api/") && response.status() >= 400) {
      refused.add(`${response.request().method()} ${url.pathname} answered ${response.status()}`);
    }
  });
}

/** The API calls made in a loop since COUNTS were taken. */
function loops(counts: Map<string, number>, limit: number = LOOP_CALLS): string[] {
  return [...counts].filter(([, n]) => n > limit)
    .map(([call, n]) => `${call} called ${n} times in ${OBSERVE_MS / 1000} s`);
}

/** Watches the page for OBSERVE_MS, then no problem since the last check. */
async function noProblem(): Promise<void> {
  calls.clear();
  refused.clear();
  await page.waitForTimeout(OBSERVE_MS);
  const found = [...problems.splice(0), ...loops(calls)];
  expect(found, found.join("; ")).toEqual([]);
}

/** The element of TEST_ID visible; else the first line of the failure names
 * where the page is (its path only, never its address) and what it met: the
 * API calls answered 4xx or 5xx, the uncaught errors (misfits-web#1325: the
 * check "compose" failed three times on "element(s) not found" alone). It is
 * the line of the issue opened by post_deploy_report.py. */
async function visible(testId: string, timeout?: number): Promise<void> {
  try {
    await expect(page.getByTestId(testId)).toBeVisible({ timeout });
  } catch (error) {
    const met = [...problems.splice(0), ...refused];
    refused.clear();
    const where = `${testId} not visible, the page on ${new URL(page.url()).pathname}`;
    const journal = `session: ${session.slice(-SESSION_SHOWN).join(", ") || "no call of /api/auth"}`;
    console.log(`post-deploy session (#1325): ${session.join(", ")}`);
    throw new Error(`${where}; ${journal}${met.length ? `; ${met.join("; ")}` : "; no API call refused, no uncaught error"}\n`
      + (error instanceof Error ? error.message : String(error)));
  }
}

test.beforeAll(async ({ browser }) => {
  test.skip(!LOGIN || !PASSWORD, "QA_TEST_LOGIN and QA_TEST_PASSWORD are not set");
  page = await browser.newPage();
  watch(page);
});

test.beforeEach(async ({}, testInfo) => {
  check = testInfo.title;
});

test.afterAll(async () => {
  await page?.close();
});

test("login", async () => {
  await page.goto("/login");
  await page.locator("#login-email").fill(LOGIN);
  await page.locator("#login-password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await expect(page, "the test account must have no 2FA").toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await noProblem();
});

test("mail", async () => {
  // misfits-web#1360: /mail showed, without any session, "Connexion au compte
  // impossible" in every folder and sent no request for the emails; the
  // selector of the account alone did not see it.
  const inbox = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/emails" && url.searchParams.get("folder") === "inbox";
  }, { timeout: 30_000 }).catch(() => null);
  await page.goto("/mail");
  await visible("account-selector-trigger");
  const answered = await inbox;
  const journal = `session: ${session.slice(-SESSION_SHOWN).join(", ") || "no call of /api/auth"}`;
  expect(answered, `no request for the emails of the inbox in 30 s (#1360); ${journal}`).not.toBeNull();
  expect(answered!.status(), `GET /api/emails?folder=inbox answered ${answered!.status()} (#1360)`).toBeLessThan(400);
  await expect(page.getByTestId("email-list-empty-connection-failed"),
    "the inbox shows \"Connexion au compte impossible\" (#1360)").toHaveCount(0);
  await noProblem();
});

test("compose", async () => {
  await page.goto("/compose");
  await visible("compose-page", 30_000);
  await noProblem();
});

/** The errors of the provider catalogue the page can show: those of
 * src/hooks/use-oauth2-providers.ts (misfits-web#1393), and the former one of
 * reimagined-guide#784. A unit test keeps it in step with the hook (#1399). */
const CATALOGUE_ERROR =
  /Provider catalogue request failed|external account service is temporarily unavailable|external account service could not be found|Unable to load external account providers/;

test("add account: provider catalogue", async () => {
  // reimagined-guide#784: "Provider catalogue request failed (HTTP 500)".
  // The accounts are managed in the admin since misfits-web#1388 (#1399).
  await page.goto("/admin/accounts");
  await visible("connect-external-account", 30_000);
  const catalogue = page.waitForResponse((r) => r.url().includes("/api/external-accounts/oauth2/providers"));
  await page.getByTestId("connect-external-account").click();
  const status = (await catalogue).status();
  expect(status, `GET /api/external-accounts/oauth2/providers answered ${status}`).toBeLessThan(400);
  await expect(page.getByText(CATALOGUE_ERROR)).toHaveCount(0);
  await noProblem();
});
