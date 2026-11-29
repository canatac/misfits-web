"use client";

/**
 * The explicit link of a GitHub account to this mailbox (#1366,
 * reimagined-guide#909; decision of the operator of 29/11/2026). Signed in
 * with the password of the mailbox, the user links GitHub here; the sign-in
 * with GitHub then opens this mailbox. Never linked automatically.
 */
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const GITHUB_LINK_PATH = "/auth/oauth/github/link";

/** The message of the return of a link, from its `?github=` parameter. */
export const GITHUB_LINK_OUTCOMES: Record<string, string> = {
  linked:
    "Votre compte GitHub est lié : la connexion GitHub ouvre maintenant cette boîte.",
  github_already_linked:
    "Ce compte GitHub est déjà lié à une autre boîte : rien n'a changé.",
  oauth_failed: "La liaison avec GitHub a échoué : réessayez.",
};

export function githubLinkOutcome(search: string): string | null {
  const outcome = new URLSearchParams(search).get("github");
  if (!outcome) return null;
  return GITHUB_LINK_OUTCOMES[outcome] ?? GITHUB_LINK_OUTCOMES.oauth_failed!;
}

export function GithubLinkSection() {
  const [linked, setLinked] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setMessage(githubLinkOutcome(window.location.search));
    apiClient
      .get<{ linked: boolean }>(GITHUB_LINK_PATH)
      .then((res) => setLinked(Boolean(res.linked)))
      .catch(() => setLinked(null));
  }, []);

  const link = useCallback(async () => {
    setBusy(true);
    try {
      const res = await apiClient.post<{ url: string }>(GITHUB_LINK_PATH);
      window.location.href = res.url;
    } catch {
      setMessage(
        "La liaison n'a pas pu commencer : connectez-vous avec l'adresse et le mot de passe de votre boîte, puis réessayez."
      );
      setBusy(false);
    }
  }, []);

  const unlink = useCallback(async () => {
    setBusy(true);
    try {
      await apiClient.delete(GITHUB_LINK_PATH);
      setLinked(false);
      setMessage("Votre compte GitHub n'est plus lié à cette boîte.");
    } catch {
      setMessage("La liaison n'a pas pu être retirée : réessayez.");
    } finally {
      setBusy(false);
    }
  }, []);

  return (
    <Card data-testid="github-link-section">
      <CardHeader>
        <CardTitle>Connexion avec GitHub</CardTitle>
        <CardDescription>
          Liez votre compte GitHub pour ouvrir cette boîte avec la connexion
          GitHub.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <p
            role="status"
            className="text-sm"
            data-testid="github-link-message"
          >
            {message}
          </p>
        )}
        {linked === null ? (
          <p className="text-sm text-[var(--color-muted-fg)]">
            État de la liaison inconnu.
          </p>
        ) : (
          <p className="text-sm" data-testid="github-link-state">
            {linked ? "Compte GitHub lié." : "Aucun compte GitHub lié."}
          </p>
        )}
        {linked ? (
          <Button variant="outline" onClick={unlink} disabled={busy}>
            Délier
          </Button>
        ) : (
          <Button onClick={link} disabled={busy}>
            Lier mon compte GitHub
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
