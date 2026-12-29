/**
 * On a phone, the end of a mail (its attachments) was cut below the screen
 * and could not be reached: a wrapper without a height kept the scroll area
 * from scrolling. jsdom has no layout, so the height chain is checked here.
 */
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ImmersiveReadingProvider } from "@/components/mail/immersive-reading";

const SRC = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

describe("the mail scrolls down to its attachments", () => {
  it("the wrapper of the scroll area is a bounded flex column", () => {
    render(
      <ImmersiveReadingProvider>
        <p>mail</p>
      </ImmersiveReadingProvider>
    );
    const wrapper = screen.getByText("mail").parentElement!;
    for (const name of ["flex", "min-h-0", "flex-1", "flex-col"]) {
      expect(wrapper.classList.contains(name), name).toBe(true);
    }
  });

  it("the scroll area takes the room left in that column", () => {
    expect(read("components/mail/email-view.tsx")).toContain(
      '<ScrollArea className="min-h-0 flex-1">'
    );
  });

  it("the page measures the visible height (dvh), not 100vh", () => {
    const page = read("app/mail/page.tsx");
    expect(page).toContain("h-dvh");
    expect(page).not.toContain("h-screen");
  });
});
