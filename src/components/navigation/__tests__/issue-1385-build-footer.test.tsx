/**
 * misfits-web#1385: the build footer is gone on mobile; the deployed builds
 * are read in the admin Changelog tab on every screen size.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { AdminChangelogResponse } from "@/types/admin-ops";
import { WorkspaceBuildFooter } from "../workspace-build-footer";
import { ChangelogTab } from "@/components/admin/tabs/ChangelogTab";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_MISFITS_WEB_BUILD_VERSION", "misfits-web@1111111aaaaaaa");
  vi.stubEnv("NEXT_PUBLIC_REIMAGINED_GUIDE_BUILD_VERSION", "reimagined-guide@2222222bbbbbbb");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AC1: no build footer on mobile", () => {
  it("is desktop only by default", () => {
    render(<WorkspaceBuildFooter />);
    const footer = screen.getByTestId("workspace-build-footer");
    expect(footer.className).toContain("hidden");
    expect(footer.className).toContain("lg:block");
  });

  it("keeps the class the /mail page gives it, still desktop only", () => {
    render(<WorkspaceBuildFooter className="shrink-0 px-3 pb-2" />);
    const footer = screen.getByTestId("workspace-build-footer");
    expect(footer.className).toContain("shrink-0");
    expect(footer.className).toContain("hidden");
    expect(footer.className).toContain("lg:block");
  });
});

describe("AC2: the deployed builds in the admin Changelog tab", () => {
  it("shows the Web and Backend commits with their links, on every size", async () => {
    const changelog = {
      data: undefined,
      isFetching: false,
      isLoading: false,
      isError: false,
    } as unknown as UseQueryResult<AdminChangelogResponse, Error>;
    render(<ChangelogTab adminChangelog={changelog} />);
    const heading = screen.getByText("Versions déployées");
    const block = heading.parentElement as HTMLElement;
    const footer = within(block).getByTestId("workspace-build-footer");
    expect(footer.className).not.toContain("hidden");
    await waitFor(() => expect(within(block).getByText(/@11111/)).toBeTruthy());
    expect(within(block).getByText(/@22222/)).toBeTruthy();
    expect(
      within(block).getByRole("link", { name: "Commit Web" }).getAttribute("href")
    ).toBe("https://github.com/canatac/misfits-web/commit/1111111aaaaaaa");
    expect(
      within(block).getByRole("link", { name: "Commit Backend" }).getAttribute("href")
    ).toBe("https://github.com/canatac/reimagined-guide/commit/2222222bbbbbbb");
  });
});
