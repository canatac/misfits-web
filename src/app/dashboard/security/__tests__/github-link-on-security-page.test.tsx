/**
 * #1366: the link of GitHub is on the security page the header opens
 * (/dashboard/security); /settings/security, linked from nowhere, was not
 * found by the operator.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: vi.fn(async () => ({ linked: false })),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock("../_components/profile-section", () => ({
  ProfileSection: () => null,
}));
vi.mock("../_components/access-keys-section", () => ({
  AccessKeysSection: () => null,
}));
vi.mock("../_components/agent-access-section", () => ({
  AgentAccessSection: () => null,
}));
vi.mock("../_components/mailbox-section", () => ({
  MailboxSection: () => null,
}));
vi.mock("../_components/llm-section", () => ({ LlmSection: () => null }));
vi.mock("../_hooks/use-security-state", () => ({
  useSecurityState: () => ({}),
}));

import DashboardSecurityPage from "../page";
import { useAuthStore } from "@/stores/auth-store";

describe("the security page the header opens (#1366)", () => {
  it("shows the link of GitHub to a signed-in user", async () => {
    useAuthStore.setState({
      user: {
        id: "u-1",
        email: "user@example.test",
        role: "user",
        twoFactorEnabled: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    } as never);
    render(<DashboardSecurityPage />);
    expect(screen.getByTestId("github-link-section")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Lier mon compte GitHub" })
    ).toBeTruthy();
  });
});
