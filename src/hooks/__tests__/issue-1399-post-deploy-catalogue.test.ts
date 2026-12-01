import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// #1399: the post-deploy check "add account: provider catalogue" goes through
// the admin (#1388) and fails on every error the catalogue can show (#1393).
const root = join(__dirname, "..", "..", "..");
const smoke = readFileSync(join(root, "tests/e2e/post-deploy.smoke.ts"), "utf8");
const hook = readFileSync(join(root, "src/hooks/use-oauth2-providers.ts"), "utf8");

function catalogueError(): RegExp {
  const found = smoke.match(/const CATALOGUE_ERROR =\s*\/(.+)\/;/);
  expect(found, "CATALOGUE_ERROR in post-deploy.smoke.ts").not.toBeNull();
  return new RegExp(found![1]);
}

function check(): string {
  const start = smoke.indexOf('test("add account: provider catalogue"');
  expect(start).toBeGreaterThan(-1);
  return smoke.slice(start, smoke.indexOf("\n});", start));
}

describe("post-deploy check of the provider catalogue (#1399)", () => {
  it("opens the accounts of the admin, not the menu of the mailbox", () => {
    const body = check();
    expect(body).toContain('page.goto("/admin/accounts")');
    expect(body).toContain('getByTestId("connect-external-account")');
    expect(body).not.toContain("add-account-menu-item");
    expect(body).not.toContain("account-selector-trigger");
  });

  it("fails on each error message the hook can show", () => {
    const messages = [...hook.matchAll(/throw new Error\(\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(messages.length).toBeGreaterThan(0);
    const error = catalogueError();
    for (const message of messages) expect(message).toMatch(error);
    expect(check()).toContain("getByText(CATALOGUE_ERROR)).toHaveCount(0)");
  });

  it("targets an element the accounts tab renders", () => {
    const tab = readFileSync(join(root, "src/components/admin/tabs/AccountsTab.tsx"), "utf8");
    expect(tab).toContain('data-testid="connect-external-account"');
  });
});
