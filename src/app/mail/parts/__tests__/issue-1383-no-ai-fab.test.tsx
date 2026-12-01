/**
 * misfits-web#1383: the floating blue « IA » button is removed from every
 * screen; the AI assistant stays in the compose screen.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "..", "..", "..");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === "__tests__" ? [] : sources(path);
    }
    return /\.(tsx?|jsx?)$/.test(name) ? [path] : [];
  });
}

describe("no floating AI button (#1383)", () => {
  it("AC1: the floating trigger is gone and rendered nowhere", () => {
    expect(existsSync(join(SRC, "components/mail/chat-trigger.tsx"))).toBe(false);
    const users = sources(SRC).filter((p) => {
      const text = readFileSync(p, "utf8");
      return text.includes("ChatTrigger") || text.includes("Open AI assistant");
    });
    expect(users).toEqual([]);
  });

  it("AC2: the compose screen keeps its AI button", () => {
    const toolbar = readFileSync(
      join(SRC, "components/mail/composer/composer-toolbar.tsx"),
      "utf8"
    );
    expect(toolbar).toContain("<AIToolbarButton");
    expect(toolbar).toContain("onClick={onToggleAI}");
    const panel = readFileSync(join(SRC, "components/mail/composer-panel.tsx"), "utf8");
    expect(panel).toContain("onToggleAI={() => setShowAIPanel((v) => !v)}");
    expect(panel).toContain("<AIComposerPanel");
  });
});
