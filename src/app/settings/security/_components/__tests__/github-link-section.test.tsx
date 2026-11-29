/**
 * #1366 (reimagined-guide#909): the explicit link of a GitHub account to the
 * mailbox, from the security settings, and the message of an unlinked one on
 * the login page.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
const post = vi.fn();
const del = vi.fn();
vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: (...args: unknown[]) => get(...args),
    post: (...args: unknown[]) => post(...args),
    delete: (...args: unknown[]) => del(...args),
  },
}));

import {
  GITHUB_LINK_OUTCOMES,
  GithubLinkSection,
  githubLinkOutcome,
} from "../github-link-section";
import { getOAuthErrorMessage } from "@/app/login/helpers";

describe("the link of GitHub in the security settings (#1366)", () => {
  const location = window.location;
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    del.mockReset();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        ...location,
        search: "",
        href: "http://web.test/settings/security",
      },
    });
  });
  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: location,
    });
  });

  it("starts the link of an unlinked mailbox and goes to GitHub", async () => {
    get.mockResolvedValue({ linked: false });
    post.mockResolvedValue({
      url: "https://github.com/login/oauth/authorize?state=s",
    });
    render(<GithubLinkSection />);
    expect(await screen.findByText("Aucun compte GitHub lié.")).toBeTruthy();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Lier mon compte GitHub" })
      );
    });
    expect(post).toHaveBeenCalledWith("/auth/oauth/github/link");
    expect(window.location.href).toBe(
      "https://github.com/login/oauth/authorize?state=s"
    );
  });

  it("shows a linked mailbox and unlinks it", async () => {
    get.mockResolvedValue({ linked: true });
    del.mockResolvedValue({ linked: false });
    render(<GithubLinkSection />);
    expect(await screen.findByText("Compte GitHub lié.")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Délier" }));
    });
    expect(del).toHaveBeenCalledWith("/auth/oauth/github/link");
    expect(screen.getByText("Aucun compte GitHub lié.")).toBeTruthy();
  });

  it("says the outcome of the return of a link", () => {
    expect(githubLinkOutcome("?github=linked")).toBe(
      GITHUB_LINK_OUTCOMES.linked
    );
    expect(githubLinkOutcome("?github=github_already_linked")).toMatch(
      /déjà lié à une autre boîte/
    );
    expect(githubLinkOutcome("?github=anything")).toBe(
      GITHUB_LINK_OUTCOMES.oauth_failed
    );
    expect(githubLinkOutcome("")).toBeNull();
  });

  it("explains on the login page that a GitHub account is linked to no mailbox", () => {
    expect(getOAuthErrorMessage("github_not_linked")).toMatch(
      /n'est lié à aucune boîte.*liez GitHub dans les paramètres de sécurité/
    );
  });
});
