"use client";

import { useState, type FormEvent } from "react";
import {
  parseDomains,
  SCOPE_LABELS,
  type AgentScope,
  type AgentTokenLimits,
  type AgentTokenRequest,
} from "../_lib/agent-tokens";

const FIELD =
  "w-full rounded-lg border border-[#242427] bg-[#0A0A0B] px-3 py-2 text-sm text-[#E0E0E0]";

interface Props {
  limits: AgentTokenLimits;
  busy: boolean;
  onSubmit: (request: AgentTokenRequest) => void;
}

/** What the user asks for: a name, permissions, a duration, quotas. */
export function AgentTokenForm({ limits, busy, onSubmit }: Props) {
  const canSend = limits.maxSendsPerDay > 0;
  const [label, setLabel] = useState("Claude Code");
  const [scopes, setScopes] = useState<AgentScope[]>(["read"]);
  const [days, setDays] = useState(Math.min(30, limits.maxDays));
  const [requests, setRequests] = useState(
    Math.min(300, limits.maxRequestsPerDay)
  );
  const [sends, setSends] = useState(Math.min(10, limits.maxSendsPerDay));
  const [domains, setDomains] = useState("");

  const offered: AgentScope[] = canSend
    ? ["read", "draft", "send"]
    : ["read", "draft"];

  const toggle = (scope: AgentScope) =>
    setScopes((s) =>
      s.includes(scope) ? s.filter((x) => x !== scope) : [...s, scope]
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const sending = scopes.includes("send");
    onSubmit({
      label: label.trim(),
      scopes,
      days,
      requestsPerDay: requests,
      sendsPerDay: sending ? sends : 0,
      allowedDomains: sending ? parseDomains(domains) : [],
    });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-[#242427] bg-[#0A0A0B] p-4 text-sm"
      data-testid="agent-token-form"
    >
      <label className="block space-y-1">
        <span className="text-xs text-[#A1A1AA]">Nom du jeton</span>
        <input
          className={FIELD}
          value={label}
          maxLength={80}
          onChange={(e) => setLabel(e.target.value)}
          required
        />
      </label>

      <fieldset className="space-y-1">
        <legend className="text-xs text-[#A1A1AA]">Permissions</legend>
        <div className="flex flex-wrap gap-4">
          {offered.map((scope) => (
            <label key={scope} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={scopes.includes(scope)}
                onChange={() => toggle(scope)}
              />
              {SCOPE_LABELS[scope]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-[#A1A1AA]">
            Durée (jours, {limits.maxDays} au plus)
          </span>
          <input
            type="number"
            className={FIELD}
            min={1}
            max={limits.maxDays}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-[#A1A1AA]">
            Requêtes par jour ({limits.maxRequestsPerDay} au plus)
          </span>
          <input
            type="number"
            className={FIELD}
            min={1}
            max={limits.maxRequestsPerDay}
            value={requests}
            onChange={(e) => setRequests(Number(e.target.value))}
          />
        </label>
      </div>

      {scopes.includes("send") && (
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs text-[#A1A1AA]">
              Envois par jour ({limits.maxSendsPerDay} au plus)
            </span>
            <input
              type="number"
              className={FIELD}
              min={1}
              max={limits.maxSendsPerDay}
              value={sends}
              onChange={(e) => setSends(Number(e.target.value))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-[#A1A1AA]">
              Domaines autorisés (vide : tous)
            </span>
            <input
              className={FIELD}
              placeholder="example.org"
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
            />
          </label>
        </div>
      )}

      <button
        type="submit"
        disabled={busy || scopes.length === 0}
        className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-black disabled:opacity-50"
      >
        Créer le jeton
      </button>
    </form>
  );
}
