/**
 * misfits-web#1387: the management of the mail accounts leaves the account
 * menu of the mailbox and is gathered in the admin (« Comptes mail »).
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("@/components/mail/add-account-modal", () => ({
  AddAccountModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="add-account-form">form</div> : null,
}));

const redirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (to: string) => redirect(to),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/admin/accounts",
}));

import { useAccountStore } from "@/stores/account-store";
import { AccountSelector } from "@/components/mail/account-selector";
import { AccountsTab } from "@/components/admin/tabs/AccountsTab";

const SRC = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

const twoAccounts = [
  { id: "a1", email: "one@misfits.ai", name: "One", color: "#f00", isDefault: true },
  { id: "a2", email: "two@misfits.ai", name: "Two", color: "#0f0", isDefault: false },
];

beforeEach(() => {
  useAccountStore.setState({
    accounts: twoAccounts.map((a) => ({ ...a })),
    activeAccountId: "a1",
    isUnifiedInbox: false,
  } as never);
});

function Wrapper({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

describe("AC1: no account management in the mailbox's account menu", () => {
  it("offers neither Add account nor Make default", () => {
    const source = read("components/mail/account-selector.tsx");
    expect(source).not.toContain("AddAccountModal");
    expect(source).not.toContain("add-account-menu-item");
    expect(source).not.toContain("setDefaultAccount");
    expect(source).not.toContain("Make default");
  });

  it("keeps the choice of the account and the unified inbox", () => {
    render(<AccountSelector />, { wrapper: Wrapper });
    expect(screen.getByTestId("account-selector-trigger").textContent).toContain("One");
    const source = read("components/mail/account-selector.tsx");
    expect(source).toContain("setActiveAccount(acc.id)");
    expect(source).toContain("toggleUnifiedInbox()");
  });
});

describe("AC2: the « Comptes mail » tab of the admin", () => {
  it("is a tab of the admin, at /admin/accounts", () => {
    expect(read("components/admin/parts/AdminConsoleHeader.tsx")).toContain(
      '["accounts", "Comptes mail"]'
    );
    expect(read("app/admin/accounts/page.tsx")).toContain('initialTab="accounts"');
    expect(read("components/admin/admin-console-page.tsx")).toContain("<AccountsTab />");
  });

  it("lists the accounts, adds one, sets the default and the signatures", () => {
    render(<AccountsTab />);
    expect(screen.getByText("Comptes mail")).toBeTruthy();
    expect(screen.getByTestId("account-signature-a1")).toBeTruthy();
    expect(screen.getByTestId("account-signature-a2")).toBeTruthy();

    fireEvent.click(screen.getByTestId("connect-external-account"));
    expect(screen.getByTestId("add-account-form")).toBeTruthy();

    expect(screen.queryByTestId("make-default-a1")).toBeNull();
    fireEvent.click(screen.getByTestId("make-default-a2"));
    const accounts = useAccountStore.getState().accounts;
    expect(accounts.find((a) => a.id === "a2")?.isDefault).toBe(true);
    expect(accounts.find((a) => a.id === "a1")?.isDefault).toBe(false);

    expect(screen.getAllByRole("button", { name: /Add signature|Edit/ })).toHaveLength(2);
  });
});

describe("AC3: /settings/accounts leads to the admin; the OAuth2 return stays", () => {
  it("redirects /settings/accounts to /admin/accounts", async () => {
    const { default: AccountsSettingsPage } = await import(
      "@/app/settings/accounts/page"
    );
    AccountsSettingsPage();
    expect(redirect).toHaveBeenCalledWith("/admin/accounts");
  });

  it("keeps the OAuth2 return address, whose links go back to the admin", () => {
    expect(read("hooks/use-oauth2-start.ts")).toContain(
      '"/settings/accounts/oauth2/callback"'
    );
    const callback = read("app/settings/accounts/oauth2/callback/page.tsx");
    expect(callback).toContain('router.push("/admin/accounts")');
    expect(callback).toContain('<Link href="/admin/accounts"');
    expect(callback).not.toMatch(/["']\/settings\/accounts["']/);
  });
});
