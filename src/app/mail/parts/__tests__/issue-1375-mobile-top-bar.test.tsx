import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MobileTopBar } from "../MobileTopBar";

function renderBar(canToggleUnified: boolean, toggleUnifiedInbox = vi.fn()) {
  render(
    <MobileTopBar
      mobileSidebarOpen={false}
      setMobileSidebarOpen={vi.fn()}
      isUnifiedInbox={false}
      canToggleUnified={canToggleUnified}
      toggleUnifiedInbox={toggleUnifiedInbox}
    />
  );
  return toggleUnifiedInbox;
}

describe("MobileTopBar unified inbox switch (#1375)", () => {
  it("shows no switch with a single account", () => {
    renderBar(false);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText("Boîte unifiée")).toBeNull();
  });

  it("shows the switch with a visible label from two accounts", () => {
    renderBar(true);
    expect(screen.getByText("Boîte unifiée")).toBeTruthy();
    const toggle = screen.getByRole("switch", { name: "Boîte unifiée" });
    expect(toggle.hasAttribute("disabled")).toBe(false);
  });

  it("toggles the unified inbox", () => {
    const toggle = renderBar(true);
    fireEvent.click(screen.getByRole("switch", { name: "Boîte unifiée" }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});
