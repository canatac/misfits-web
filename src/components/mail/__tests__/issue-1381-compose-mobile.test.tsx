/**
 * misfits-web#1381: on mobile, /compose put Envoyer below the screen (the
 * shell let the composer grow with its content) and showed keyboard
 * shortcut descriptions.
 */
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Bold } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToolbarButton } from "@/components/mail/tiptap-editor/ToolbarButton";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/compose",
}));

const SRC = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

describe("AC1: Envoyer stays on screen", () => {
  it("the shell can fill the visible height, and fills it on /compose", async () => {
    const { useMailLayoutStore } = await import("@/stores/mail-layout-store");
    useMailLayoutStore.setState({ hydrated: true });
    const { NovamailWorkspaceShell } = await import(
      "@/components/navigation/novamail-workspace-shell"
    );
    const { unmount } = render(
      <NovamailWorkspaceShell fill>
        <p>page</p>
      </NovamailWorkspaceShell>
    );
    const content = screen.getByTestId("workspace-content");
    expect(content.className).toContain("h-full");
    expect(content.className).not.toContain("min-h-full");
    expect((content.firstElementChild as HTMLElement).className).toContain("min-h-0");
    unmount();

    render(
      <NovamailWorkspaceShell>
        <p>page</p>
      </NovamailWorkspaceShell>
    );
    expect(screen.getByTestId("workspace-content").className).toContain("min-h-full");

    expect(read("app/compose/page.tsx")).toMatch(/<NovamailWorkspaceShell[^>]*\bfill\b/);
  });

  it("the shell measures the visible viewport (dvh), not 100vh", () => {
    const shell = read("components/navigation/novamail-workspace-shell.tsx");
    expect(shell).toContain("h-dvh");
    expect(shell).not.toContain("h-screen flex-col");
  });

  it("the composer body scrolls inside, its footer (Envoyer) stays", () => {
    expect(read("components/mail/composer-panel.tsx")).toContain(
      '<ScrollArea className="min-h-0 flex-1">'
    );
  });
});

describe("AC2: no shortcut description on mobile", () => {
  it("the editor's placeholder names no shortcut", () => {
    const panel = read("components/mail/composer-panel.tsx");
    expect(panel).toContain('placeholder="Write your email…"');
    expect(panel).not.toMatch(/Ctrl\+Enter/);
  });

  it("the toolbar's labels name no shortcut; the tooltip's shortcut is desktop-only", () => {
    const toolbar = read("components/mail/tiptap-editor/EditorToolbar.tsx");
    expect(toolbar).not.toMatch(/label="[^"]*Ctrl/);
    render(
      <TooltipProvider>
        <ToolbarButton icon={Bold} label="Bold" shortcut="Ctrl+B" onClick={vi.fn()} />
      </TooltipProvider>
    );
    const button = screen.getByRole("button", { name: "Bold" });
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Control+B");
  });
});

describe("AC3: desktop keeps the shortcuts", () => {
  it("the footer hint stays from 640 px", () => {
    expect(read("components/mail/composer/composer-footer.tsx")).toContain(
      '<span className="hidden text-xs text-[var(--color-muted-fg)] sm:inline">'
    );
  });

  it("the tooltip shows the shortcut from 1024 px", () => {
    const button = read("components/mail/tiptap-editor/ToolbarButton.tsx");
    expect(button).toContain('className="hidden lg:inline" data-testid="toolbar-shortcut"');
    const toolbar = read("components/mail/tiptap-editor/EditorToolbar.tsx");
    for (const key of ["B", "I", "U"]) expect(toolbar).toContain(`shortcut="Ctrl+${key}"`);
  });
});
