import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client-errors";

vi.mock("@/lib/api-client", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import { apiClient } from "@/lib/api-client";
import { AgentAccessSection } from "../agent-access-section";

const limits = {
  enabled: true,
  maxDays: 90,
  maxRequestsPerDay: 1000,
  maxSendsPerDay: 0,
  maxActive: 5,
};

const token = {
  tokenId: "abc123",
  label: "Claude Code",
  scopes: ["read", "draft"],
  createdAt: "2026-12-01T00:00:00Z",
  expiresAt: "2026-12-31T00:00:00Z",
  state: "active",
  requestsPerDay: 300,
  sendsPerDay: 0,
  allowedDomains: [],
  usedToday: { requests: 12, sends: 0 },
};

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
const del = vi.mocked(apiClient.delete);

describe("AgentAccessSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    get.mockResolvedValue({ tokens: [token], limits });
  });

  it("lists the tokens with their use today", async () => {
    render(<AgentAccessSection />);
    expect(await screen.findByText("Claude Code")).toBeTruthy();
    expect(screen.getByText(/12\/300/)).toBeTruthy();
    expect(get).toHaveBeenCalledWith("/agent-tokens");
  });

  it("does not offer sending when the operator does not allow it", async () => {
    render(<AgentAccessSection />);
    await screen.findByTestId("agent-token-form");
    expect(screen.queryByLabelText("Envoyer")).toBeNull();
    expect(screen.getByLabelText("Lire")).toBeTruthy();
  });

  it("creates a token and shows it once, with the Claude Code command", async () => {
    post.mockResolvedValue({ token: "mbx_abc_secret", tokenInfo: token });
    render(<AgentAccessSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Créer le jeton" })
    );
    const shown = await screen.findByTestId("agent-token-created");
    expect(shown.textContent).toContain("MAILBOX_API_TOKEN=mbx_abc_secret");
    expect(post).toHaveBeenCalledWith("/agent-tokens", {
      label: "Claude Code",
      scopes: ["read"],
      days: 30,
      requestsPerDay: 300,
      sendsPerDay: 0,
      allowedDomains: [],
    });
    fireEvent.click(
      screen.getByRole("button", { name: "J'ai copié le jeton" })
    );
    expect(screen.queryByTestId("agent-token-created")).toBeNull();
  });

  it("revokes a token", async () => {
    del.mockResolvedValue(undefined);
    render(<AgentAccessSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Révoquer" }));
    await waitFor(() =>
      expect(del).toHaveBeenCalledWith("/agent-tokens/abc123")
    );
  });

  it("explains a refusal of the server in French", async () => {
    post.mockRejectedValue(
      new ApiError(422, "At most 5 active tokens", { code: "TOO_MANY_TOKENS" })
    );
    render(<AgentAccessSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Créer le jeton" })
    );
    expect((await screen.findByTestId("agent-message")).textContent).toContain(
      "déjà 5 jetons actifs"
    );
  });

  it("says when only the administrator creates tokens", async () => {
    get.mockResolvedValue({
      tokens: [],
      limits: { ...limits, enabled: false },
    });
    render(<AgentAccessSection />);
    expect(await screen.findByText(/seul l'administrateur/)).toBeTruthy();
    expect(screen.queryByTestId("agent-token-form")).toBeNull();
  });
});
