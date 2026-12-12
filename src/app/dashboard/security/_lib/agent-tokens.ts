/**
 * Agent tokens of the signed-in user's mailbox (`/api/agent-tokens`,
 * reimagined-guide `agent_api/self_service.rs`). An agent (Claude Code, a
 * script) uses one to read the mailbox, write drafts and, if the operator
 * allows it, send, through the agent API and its MCP server.
 */
import { apiClient } from "@/lib/api-client";

export const AGENT_TOKENS_PATH = "/agent-tokens";

export type AgentScope = "read" | "draft" | "send";
export type AgentTokenState = "active" | "expired" | "revoked";

export interface AgentToken {
  tokenId: string;
  label: string;
  scopes: AgentScope[];
  createdAt: string;
  expiresAt: string;
  state: AgentTokenState;
  requestsPerDay: number;
  sendsPerDay: number;
  allowedDomains: string[];
  usedToday: { requests: number; sends: number };
}

export interface AgentTokenLimits {
  enabled: boolean;
  maxDays: number;
  maxRequestsPerDay: number;
  /** 0: tokens created here cannot send. */
  maxSendsPerDay: number;
  maxActive: number;
}

export interface AgentTokenRequest {
  label: string;
  scopes: AgentScope[];
  days: number;
  requestsPerDay: number;
  sendsPerDay: number;
  allowedDomains: string[];
}

export interface CreatedAgentToken {
  /** The full token: shown once, never again. */
  token: string;
  tokenInfo: AgentToken;
}

export function listAgentTokens() {
  return apiClient.get<{ tokens: AgentToken[]; limits: AgentTokenLimits }>(
    AGENT_TOKENS_PATH
  );
}

export function createAgentToken(request: AgentTokenRequest) {
  return apiClient.post<CreatedAgentToken>(AGENT_TOKENS_PATH, request);
}

export function revokeAgentToken(tokenId: string) {
  return apiClient.delete<void>(
    `${AGENT_TOKENS_PATH}/${encodeURIComponent(tokenId)}`
  );
}

export const SCOPE_LABELS: Record<AgentScope, string> = {
  read: "Lire",
  draft: "Écrire des brouillons",
  send: "Envoyer",
};

export const STATE_LABELS: Record<AgentTokenState, string> = {
  active: "Actif",
  expired: "Expiré",
  revoked: "Révoqué",
};

/** The command that adds the mailbox's MCP server to Claude Code. */
export function claudeCodeCommand(origin: string, token: string): string {
  return `claude mcp add mailbox -e MAILBOX_API_URL=${origin} -e MAILBOX_API_TOKEN=${token} -- mailbox-mcp`;
}

/** Domains typed one per line or separated by commas or spaces. */
export function parseDomains(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

/** French messages for the server's refusal codes. */
export function refusalMessage(
  code: string | undefined,
  limits: AgentTokenLimits | null
): string | null {
  const max = limits ?? null;
  switch (code) {
    case "SELF_SERVICE_OFF":
      return "Seul l'administrateur peut créer des jetons sur ce serveur.";
    case "SELF_SERVICE_UNAVAILABLE":
      return "La création de jetons est indisponible sur ce serveur.";
    case "MAILBOX_NOT_SUPPORTED":
      return "Le nom de cette boîte ne permet pas de créer des jetons.";
    case "TOO_MANY_TOKENS":
      return `Vous avez déjà ${max?.maxActive ?? "le maximum de"} jetons actifs : révoquez-en un d'abord.`;
    case "LABEL_REQUIRED":
      return "Donnez un nom au jeton (80 caractères au plus).";
    case "SCOPE_REQUIRED":
    case "SCOPE_UNKNOWN":
      return "Choisissez au moins une permission.";
    case "SEND_NOT_OFFERED":
      return "L'envoi n'est pas proposé pour les jetons créés ici.";
    case "DAYS_OUT_OF_RANGE":
      return `Durée : de 1 à ${max?.maxDays ?? "?"} jours.`;
    case "REQUESTS_OUT_OF_RANGE":
      return `Requêtes par jour : de 1 à ${max?.maxRequestsPerDay ?? "?"}.`;
    case "SENDS_OUT_OF_RANGE":
      return `Envois par jour : de 1 à ${max?.maxSendsPerDay ?? "?"}.`;
    case "DOMAIN_INVALID":
      return "Un des domaines n'est pas valide (exemple : example.org).";
    case "TOKEN_NOT_FOUND":
      return "Ce jeton n'existe plus.";
    default:
      return null;
  }
}

/** The message to show for a failed call. */
export function errorMessage(
  err: unknown,
  limits: AgentTokenLimits | null,
  fallback: string
): string {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code ?? "")
      : undefined;
  return refusalMessage(code, limits) ?? fallback;
}
