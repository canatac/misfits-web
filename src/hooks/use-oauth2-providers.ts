"use client";

/**
 * Fetch the OAuth2 provider catalogue from the backend.
 *
 * The client calls the Next.js proxy route (src/app/api/external-accounts/oauth2/providers/route.ts),
 * which forwards to the backend documented in reimagined-guide PR #738.
 */
import * as React from "react";
import type { OAuth2ProviderOption } from "@/components/mail/add-account-modal/oauth2-provider-picker";
import { useI18n } from "@/i18n/provider";

export interface UseOAuth2ProvidersResult {
  options: OAuth2ProviderOption[] | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useOAuth2Providers(enabled: boolean): UseOAuth2ProvidersResult {
  const { t } = useI18n();
  const [options, setOptions] = React.useState<OAuth2ProviderOption[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/external-accounts/oauth2/providers", {
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) {
          // User-friendly error messages based on HTTP status
          if (response.status === 500) {
            throw new Error(t("oauth2Providers.error.serverError"));
          } else if (response.status === 404) {
            throw new Error(t("oauth2Providers.error.notFound"));
          } else if (response.status >= 400 && response.status < 500) {
            throw new Error(t("oauth2Providers.error.clientError"));
          } else {
            throw new Error(t("oauth2Providers.error.generic"));
          }
        }
        const payload = (await response.json()) as {
          providers?: OAuth2ProviderOption[];
        };
        return payload.providers ?? [];
      })
      .then((providers) => {
        if (cancelled) return;
        setOptions(providers);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        // User-friendly error message for network errors
        const userFriendlyMessage = t("oauth2Providers.error.network");
        setError(userFriendlyMessage);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, attempt, t]);

  return {
    options,
    loading,
    error,
    reload: () => setAttempt((n) => n + 1),
  };
}