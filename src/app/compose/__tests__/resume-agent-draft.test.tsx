/**
 * The link an agent gives after saving a draft, /compose?draft=ID, opens the
 * composer with the draft and its attachments; once sent, the draft leaves
 * the Drafts folder.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

let panelProps: { onSent?: () => void } = {};
const resumeDraft = vi.fn();
const fileAwayDraft = vi.fn(async (_id: string) => ({}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("draft=d1"),
}));
vi.mock("@/components/navigation/novamail-workspace-shell", () => ({
  NovamailWorkspaceShell: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/components/mail/composer-panel", () => ({
  ComposerPanel: (props: { onSent?: () => void }) => {
    panelProps = props;
    return <div data-testid="composer" />;
  },
}));
vi.mock("../_lib/resume-draft", () => ({
  resumeDraft: (id: string) => resumeDraft(id),
  fileAwayDraft: (id: string) => fileAwayDraft(id),
}));

describe("resume an agent's draft", () => {
  beforeEach(() => {
    panelProps = {};
    vi.clearAllMocks();
  });

  it("loads the draft and its attachments into the composer", async () => {
    const file = new File(["%PDF"], "devis.pdf", { type: "application/pdf" });
    resumeDraft.mockResolvedValue({
      prefill: {
        from: "alice+F2026-118@example.org",
        to: [{ id: "r1", email: "marie@example.org", type: "to" }],
        subject: "Devis",
        body: "Bonjour",
      },
      attachments: [
        {
          id: "a1",
          filename: "devis.pdf",
          contentType: "application/pdf",
          size: 4,
          progress: 100,
          status: "done",
          file,
        },
      ],
    });
    const { useComposerStore } = await import("@/stores/composer-store");
    const { default: ComposePage } = await import("../page");
    render(<ComposePage />);
    expect(screen.getByTestId("draft-resume-status").textContent).toContain(
      "Chargement"
    );
    await waitFor(() =>
      expect(useComposerStore.getState().subject).toBe("Devis")
    );
    const s = useComposerStore.getState();
    expect(resumeDraft).toHaveBeenCalledWith("d1");
    expect(s.to.map((r) => r.email)).toEqual(["marie@example.org"]);
    expect(s.attachments.map((a) => a.filename)).toEqual(["devis.pdf"]);
    expect(screen.queryByTestId("draft-resume-status")).toBeNull();
    expect(s.from).toBe("alice+F2026-118@example.org");
    expect(screen.getByTestId("draft-sender").textContent).toContain(
      "alice+F2026-118@example.org"
    );

    act(() => panelProps.onSent!());
    expect(fileAwayDraft).toHaveBeenCalledWith("d1");
  });

  it("says so when the draft cannot be loaded", async () => {
    resumeDraft.mockRejectedValue(new Error("404"));
    const { default: ComposePage } = await import("../page");
    render(<ComposePage />);
    expect(await screen.findByText(/n'a pas pu être chargé/)).toBeTruthy();
  });
});
