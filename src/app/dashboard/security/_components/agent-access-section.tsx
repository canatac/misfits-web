"use client";

/**
 * Agent access: the user creates and revokes the tokens an agent (Claude
 * Code through the `mailbox-mcp` server, a script) uses to reach this
 * mailbox, within the limits the operator sets. A new token is shown once.
 */
import { useCallback, useEffect, useState } from "react";
import {
  claudeCodeCommand,
  createAgentToken,
  errorMessage,
  listAgentTokens,
  revokeAgentToken,
  SCOPE_LABELS,
  STATE_LABELS,
  type AgentToken,
  type AgentTokenLimits,
  type AgentTokenRequest,
} from "../_lib/agent-tokens";
import { AgentTokenForm } from "./agent-token-form";

const BOX = "rounded-xl border border-[#242427] bg-[#0A0A0B] p-3 text-xs";

function TokenRow({
  token,
  busy,
  onRevoke,
}: {
  token: AgentToken;
  busy: boolean;
  onRevoke: (id: string) => void;
}) {
  return (
    <li className={BOX} data-testid="agent-token">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-[#E0E0E0]">{token.label}</p>
        <span className="text-[#A1A1AA]">{STATE_LABELS[token.state]}</span>
      </div>
      <p className="mt-1 text-[#71717A]">
        {token.scopes.map((s) => SCOPE_LABELS[s] ?? s).join(", ")} · expire le{" "}
        {new Date(token.expiresAt).toLocaleDateString("fr-FR")}
      </p>
      <p className="mt-1 text-[#71717A]">
        Aujourd&apos;hui : {token.usedToday.requests}/{token.requestsPerDay}{" "}
        requêtes
        {token.sendsPerDay > 0 &&
          `, ${token.usedToday.sends}/${token.sendsPerDay} envois`}
      </p>
      {token.state === "active" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onRevoke(token.tokenId)}
          className="mt-2 text-red-400 hover:underline disabled:opacity-50"
        >
          Révoquer
        </button>
      )}
    </li>
  );
}

function NewToken({ token, onDone }: { token: string; onDone: () => void }) {
  const command = claudeCodeCommand(window.location.origin, token);
  const copy = () => void navigator.clipboard?.writeText(command);
  return (
    <div className={BOX} data-testid="agent-token-created">
      <p className="text-[#E0E0E0]">
        Copiez ce jeton maintenant : il ne sera plus affiché. Pour Claude Code,
        lancez :
      </p>
      <pre className="mt-2 overflow-x-auto font-mono break-all whitespace-pre-wrap text-[#D4D4D8]">
        {command}
      </pre>
      <div className="mt-2 flex gap-3">
        <button type="button" onClick={copy} className="hover:underline">
          Copier la commande
        </button>
        <button type="button" onClick={onDone} className="hover:underline">
          J&apos;ai copié le jeton
        </button>
      </div>
    </div>
  );
}

export function AgentAccessSection() {
  const [tokens, setTokens] = useState<AgentToken[]>([]);
  const [limits, setLimits] = useState<AgentTokenLimits | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await listAgentTokens();
      setTokens(res.tokens);
      setLimits(res.limits);
    } catch (err) {
      setMessage(errorMessage(err, null, "Les jetons n'ont pas pu être lus."));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = async (request: AgentTokenRequest) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await createAgentToken(request);
      setCreated(res.token);
      await refresh();
    } catch (err) {
      setMessage(errorMessage(err, limits, "Le jeton n'a pas pu être créé."));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (tokenId: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await revokeAgentToken(tokenId);
      await refresh();
    } catch (err) {
      setMessage(
        errorMessage(err, limits, "Le jeton n'a pas pu être révoqué.")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="rounded-2xl border border-[#242427] bg-[#121214] p-5"
      data-testid="agent-access-section"
    >
      <h2 className="mb-1 text-sm font-semibold tracking-wide text-[#71717A] uppercase">
        Accès des agents
      </h2>
      <p className="mb-4 text-xs text-[#A1A1AA]">
        Un jeton permet à un agent (Claude Code, un script) de lire cette boîte
        et d&apos;y écrire des brouillons, avec une durée et des quotas par
        jour. Révoquez-le dès qu&apos;il ne sert plus.
      </p>
      {message && (
        <p role="status" className="mb-3 text-sm" data-testid="agent-message">
          {message}
        </p>
      )}
      <div className="space-y-3">
        {created && (
          <NewToken token={created} onDone={() => setCreated(null)} />
        )}
        {limits && !limits.enabled && (
          <p className="text-sm text-[#A1A1AA]">
            Sur ce serveur, seul l&apos;administrateur crée les jetons.
          </p>
        )}
        {limits?.enabled && !created && (
          <AgentTokenForm limits={limits} busy={busy} onSubmit={create} />
        )}
        {tokens.length > 0 && (
          <ul className="space-y-2">
            {tokens.map((t) => (
              <TokenRow
                key={t.tokenId}
                token={t}
                busy={busy}
                onRevoke={revoke}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
