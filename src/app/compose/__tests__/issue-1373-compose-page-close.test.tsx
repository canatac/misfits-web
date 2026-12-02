/**
 * misfits-web#1373: the compose page gave its composer no onClose, so no
 * close button: the operator could not leave it. Now its close button
 * closes the composer and goes back to the inbox.
 */
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const push = vi.fn();
let panelProps: { variant?: string; onClose?: () => void } = {};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/components/navigation/novamail-workspace-shell", () => ({
  NovamailWorkspaceShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/mail/composer-panel", () => ({
  ComposerPanel: (props: { variant?: string; onClose?: () => void }) => {
    panelProps = props;
    return <div data-testid="composer" />;
  },
}));

describe("the compose page can be left (#1373)", () => {
  beforeEach(() => {
    push.mockClear();
    panelProps = {};
  });

  it("AC3: its composer has a close that closes it and goes back to the inbox", async () => {
    const { useComposerStore } = await import("@/stores/composer-store");
    const { default: ComposePage } = await import("../page");
    render(<ComposePage />);
    expect(panelProps.variant).toBe("page");
    expect(typeof panelProps.onClose).toBe("function");
    expect(useComposerStore.getState().composerOpen).toBe(true);
    act(() => panelProps.onClose!());
    expect(useComposerStore.getState().composerOpen).toBe(false);
    expect(push).toHaveBeenCalledWith("/mail");
  });
});
