/**
 * misfits-web#1378: the settings pages had no shell, hence no navigation.
 * They are now rendered in the workspace shell, except the OAuth2 return.
 */
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

let pathname = "/settings/accounts";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));
vi.mock("@/components/navigation/novamail-workspace-shell", () => ({
  NovamailWorkspaceShell: ({ children }: { children: ReactNode }) => (
    <div data-testid="workspace-shell">{children}</div>
  ),
}));

import SettingsLayout from "../layout";

describe("settings pages are in the workspace shell (#1378)", () => {
  beforeEach(() => {
    pathname = "/settings/accounts";
  });

  it.each([
    "/settings/accounts",
    "/settings/ai",
    "/settings/composing",
    "/settings/domains/bimi",
    "/settings/export",
    "/settings/security",
    "/settings/statistics",
  ])("AC1: %s is rendered in the shell", (path) => {
    pathname = path;
    render(
      <SettingsLayout>
        <p>page</p>
      </SettingsLayout>
    );
    const shell = screen.getByTestId("workspace-shell");
    expect(shell.textContent).toContain("page");
  });

  it("AC1: the OAuth2 return stays without the shell", () => {
    pathname = "/settings/accounts/oauth2/callback";
    render(
      <SettingsLayout>
        <p>callback</p>
      </SettingsLayout>
    );
    expect(screen.queryByTestId("workspace-shell")).toBeNull();
    expect(screen.getByText("callback")).toBeTruthy();
  });
});
