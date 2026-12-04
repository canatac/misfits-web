import React, { useState } from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { KeyboardShortcutsHelp, HelpButton } from "@/components/mail/keyboard-shortcuts-help";
import { useMailShortcuts } from "@/hooks/use-mail-shortcuts";

afterEach(() => cleanup());

describe("KeyboardShortcutsHelp (MW-2026-122)", () => {
  it("renders nothing when closed", () => {
    render(<KeyboardShortcutsHelp open={false} onClose={() => {}} />);
    expect(screen.queryByTestId("keyboard-shortcuts-help")).toBeNull();
  });

  it("opens from the help button", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <HelpButton onClick={() => setOpen(true)} />
          <KeyboardShortcutsHelp open={open} onClose={() => setOpen(false)} />
        </div>
      );
    }
    render(<Harness />);
    expect(screen.queryByTestId("keyboard-shortcuts-help")).toBeNull();
    fireEvent.click(screen.getByTestId("help-button"));
    expect(screen.getByTestId("keyboard-shortcuts-help")).toBeTruthy();
    expect(screen.getByText("Raccourcis clavier")).toBeTruthy();
  });

  it("groups shortcuts by category", () => {
    render(<KeyboardShortcutsHelp open={true} onClose={() => {}} />);
    for (const category of ["Navigation", "Composition", "Actions", "Recherche"]) {
      expect(screen.getByText(category)).toBeTruthy();
    }
  });

  it("filters by shortcut name", () => {
    render(<KeyboardShortcutsHelp open={true} onClose={() => {}} />);
    const input = screen.getByLabelText("Filtrer les raccourcis");
    fireEvent.change(input, { target: { value: "archiver" } });
    expect(screen.getByText("Archiver")).toBeTruthy();
    expect(screen.queryByText("Répondre")).toBeNull();
  });

  it("shows a link to the full documentation", () => {
    render(<KeyboardShortcutsHelp open={true} onClose={() => {}} />);
    const link = screen.getByText("Documentation complète");
    expect(link.getAttribute("href")).toBe("/docs/USAGE.md");
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(<KeyboardShortcutsHelp open={true} onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on click outside", () => {
    const onClose = vi.fn();
    render(<KeyboardShortcutsHelp open={true} onClose={onClose} />);
    fireEvent.click(screen.getByTestId("keyboard-shortcuts-help"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// #1330: the help panel of the keyboard shortcuts.
describe("KeyboardShortcutsHelp by context (#1330)", () => {
  it("AC1: Ctrl+/ opens the help panel", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      const noop = () => {};
      useMailShortcuts({
        onNext: noop,
        onPrev: noop,
        onArchive: noop,
        onDelete: noop,
        onCompose: noop,
        onSearchFocus: noop,
        onClose: noop,
        onToggleShortcutsHelp: () => setOpen((prev) => !prev),
      });
      return <KeyboardShortcutsHelp open={open} onClose={() => setOpen(false)} />;
    }
    render(<Harness />);
    expect(screen.queryByTestId("keyboard-shortcuts-help")).toBeNull();
    fireEvent.keyDown(document.body, { key: "/", ctrlKey: true });
    expect(screen.getByTestId("keyboard-shortcuts-help")).toBeTruthy();
  });

  it("AC2: lists every shortcut, grouped by context: inbox, compose, settings", () => {
    render(<KeyboardShortcutsHelp open={true} onClose={() => {}} />);
    const contexts = screen.getAllByRole("region").map((s) => s.getAttribute("aria-label"));
    expect(contexts).toEqual(["Boîte de réception", "Rédaction", "Réglages"]);
    const inbox = within(screen.getByTestId("shortcuts-context-inbox"));
    expect(inbox.getByText("Archiver")).toBeTruthy();
    expect(inbox.getByText("Rechercher")).toBeTruthy();
    const compose = within(screen.getByTestId("shortcuts-context-compose"));
    expect(compose.getByText("Envoyer le message")).toBeTruthy();
    expect(compose.queryByText("Archiver")).toBeNull();
    const settings = within(screen.getByTestId("shortcuts-context-settings"));
    expect(settings.getByText("Afficher / masquer la barre latérale")).toBeTruthy();
    // No shortcut is lost: the 17 of the panel, each in one context.
    const rows = screen
      .getAllByRole("region")
      .flatMap((s) => Array.from(s.querySelectorAll("div.justify-between")));
    expect(rows).toHaveLength(17);
  });

  it("AC3: the search keeps only the contexts of the shortcuts found", () => {
    render(<KeyboardShortcutsHelp open={true} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Filtrer les raccourcis"), {
      target: { value: "envoyer" },
    });
    expect(screen.getByTestId("shortcuts-context-compose")).toBeTruthy();
    expect(screen.queryByTestId("shortcuts-context-inbox")).toBeNull();
    expect(screen.queryByTestId("shortcuts-context-settings")).toBeNull();
    fireEvent.change(screen.getByLabelText("Filtrer les raccourcis"), {
      target: { value: "introuvable" },
    });
    expect(screen.getByText(/Aucun raccourci trouvé/)).toBeTruthy();
  });

  it("AC4: Escape closes the panel", () => {
    const onClose = vi.fn();
    render(<KeyboardShortcutsHelp open={true} onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
