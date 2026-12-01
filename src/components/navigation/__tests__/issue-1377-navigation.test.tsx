/**
 * misfits-web#1377: one navigation on every page — bottom tabs on mobile,
 * a compact rail on desktop, both read from one list.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/dashboard";
const push = vi.fn();
const logout = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}));
vi.mock("@/hooks/use-auth", () => ({
  useLogoutAction: () => logout,
}));

import { NAV_ITEMS, navItemsFor } from "../nav-items";
import { AppRail } from "../app-rail";
import { MobileTabBar, MobileTabBarSpacer } from "../mobile-tab-bar";
import { useMailLayoutStore } from "@/stores/mail-layout-store";

const SRC = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

beforeEach(() => {
  pathname = "/dashboard";
  push.mockClear();
  logout.mockClear();
  useMailLayoutStore.setState({ railPinned: false });
});

describe("AC1: one navigation list", () => {
  it("the rail and the mobile tabs and sheet all come from NAV_ITEMS", () => {
    const rail = [...navItemsFor("rail", "main"), ...navItemsFor("rail", "bottom")];
    const mobile = [...navItemsFor("mobile", "tab"), ...navItemsFor("mobile", "more")];
    expect(rail.map((i) => i.id).sort()).toEqual(NAV_ITEMS.map((i) => i.id).sort());
    expect(mobile.map((i) => i.id).sort()).toEqual(NAV_ITEMS.map((i) => i.id).sort());
  });

  it("Docs has one entry, to /docs", () => {
    expect(NAV_ITEMS.filter((i) => i.label === "Docs").map((i) => i.href)).toEqual(["/docs"]);
    expect(NAV_ITEMS.some((i) => i.href === "/documentation")).toBe(false);
  });

  it("no other navigation list is left", () => {
    expect(() => read("components/mail/novamail-icon-rail.tsx")).toThrow();
    expect(() => read("components/mail/sidebar-parts/workspace-nav-items.tsx")).toThrow();
  });
});

describe("AC2: mobile bottom tabs", () => {
  it("shows Mail, Agenda, Écrire, Dashboard, Plus in that order", () => {
    render(<MobileTabBar />);
    const nav = screen.getByRole("navigation", { name: "Navigation mobile" });
    expect(nav.className).toContain("lg:hidden");
    const names = Array.from(nav.querySelectorAll("a, button")).map((el) =>
      el.textContent?.trim()
    );
    expect(names).toEqual(["Mail", "Agenda", "Écrire", "Dashboard", "Plus"]);
  });

  it("marks the current page's tab", () => {
    pathname = "/calendar";
    render(<MobileTabBar />);
    expect(screen.getByRole("link", { name: "Agenda" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Mail" }).getAttribute("aria-current")).toBeNull();
  });

  it("Écrire opens /compose, or the given composer", () => {
    render(<MobileTabBar />);
    fireEvent.click(screen.getByRole("button", { name: "Écrire" }));
    expect(push).toHaveBeenCalledWith("/compose");
  });

  it("Écrire on /mail opens the inline composer", () => {
    const onCompose = vi.fn();
    render(<MobileTabBar onCompose={onCompose} />);
    fireEvent.click(screen.getByRole("button", { name: "Écrire" }));
    expect(onCompose).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it("the shell and /mail render the tab bar", () => {
    expect(read("components/navigation/novamail-workspace-shell.tsx")).toContain("<MobileTabBar />");
    expect(read("app/mail/page.tsx")).toContain("<MobileTabBar onCompose={handleCompose} />");
  });
});

describe("AC3: the « Plus » sheet", () => {
  const openSheet = () => {
    render(<MobileTabBar />);
    fireEvent.click(screen.getByRole("button", { name: "Plus" }));
    return screen.getByRole("dialog", { name: "Plus" });
  };

  it("lists Fichiers, Newsletters, Traduction, Docs, Paramètres, Admin, Déconnexion", () => {
    const sheet = openSheet();
    const names = Array.from(sheet.querySelectorAll("a, button")).map((el) =>
      el.textContent?.trim()
    );
    expect(names).toEqual([
      "Fichiers",
      "Newsletters",
      "Traduction",
      "Docs",
      "Paramètres",
      "Admin",
      "Déconnexion",
    ]);
    expect(within(sheet).getByRole("link", { name: "Paramètres" }).getAttribute("href")).toBe(
      "/settings/accounts"
    );
  });

  it("Escape closes it", () => {
    openSheet();
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("a click on the backdrop closes it", () => {
    openSheet();
    fireEvent.click(screen.getByTestId("more-sheet-backdrop"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Déconnexion logs out", () => {
    const sheet = openSheet();
    fireEvent.click(within(sheet).getByRole("button", { name: "Déconnexion" }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});

describe("AC4: desktop rail", () => {
  it("is a desktop-only navigation with apps, no mail folders", () => {
    render(<AppRail onCompose={vi.fn()} />);
    const nav = screen.getByRole("navigation", { name: "Navigation principale" });
    expect(nav.className).toContain("hidden");
    expect(nav.className).toContain("lg:flex");
    const links = within(nav).getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(links).toEqual(NAV_ITEMS.map((i) => i.href));
    for (const folder of ["Boîte de réception", "Envoyés", "Brouillons", "Spam", "Corbeille"]) {
      expect(within(nav).queryByText(folder)).toBeNull();
    }
  });

  it("every entry has a hover label", () => {
    render(<AppRail onCompose={vi.fn()} />);
    const tips = screen.getAllByRole("tooltip").map((t) => t.textContent);
    expect(tips).toEqual([
      "Écrire",
      ...NAV_ITEMS.map((i) => i.label),
      "Épingler le menu",
      "Déconnexion",
    ]);
    for (const tip of screen.getAllByRole("tooltip")) {
      expect(tip.className).toContain("group-hover:opacity-100");
    }
  });

  it("marks the current page", () => {
    pathname = "/settings/security";
    render(<AppRail onCompose={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Paramètres" }).getAttribute("aria-current")).toBe("page");
  });

  it("is in the shell and on /mail whether the folder sidebar is open or not", () => {
    const shell = read("components/navigation/novamail-workspace-shell.tsx");
    expect(shell).toContain("<AppRail");
    expect(shell).not.toContain("MailSidebar");
    const host = read("app/mail/parts/MailSidebarHost.tsx");
    expect(host).toContain("      <AppRail onCompose={onCompose} />");
  });
});

describe("AC5: the pin shows the labels and is remembered", () => {
  it("pinning shows the labels inline and widens the rail", () => {
    render(<AppRail onCompose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Épingler le menu" }));
    const nav = screen.getByRole("navigation", { name: "Navigation principale" });
    expect(nav.getAttribute("data-pinned")).toBe("true");
    expect(nav.className).toContain("w-56");
    expect(screen.queryAllByRole("tooltip")).toHaveLength(0);
    expect(within(nav).getByText("Dashboard")).toBeTruthy();
    expect(useMailLayoutStore.getState().railPinned).toBe(true);
  });

  it("the choice is persisted", () => {
    useMailLayoutStore.getState().toggleRailPinned();
    const stored = JSON.parse(localStorage.getItem("misfits-mail-layout") ?? "{}");
    expect(stored.state.railPinned).toBe(true);
  });
});

describe("AC6: the tabs hide no content", () => {
  it("the spacer reserves the tab bar's height on mobile only", () => {
    const { container } = render(<MobileTabBarSpacer />);
    const spacer = container.firstElementChild as HTMLElement;
    expect(spacer.className).toContain("h-16");
    expect(spacer.className).toContain("lg:hidden");
  });

  it("the shell and /mail end with the spacer", () => {
    expect(read("components/navigation/novamail-workspace-shell.tsx")).toContain("<MobileTabBarSpacer />");
    expect(read("app/mail/page.tsx")).toContain("<MobileTabBarSpacer />");
  });
});
