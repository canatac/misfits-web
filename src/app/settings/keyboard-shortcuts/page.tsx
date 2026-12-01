"use client";

import { HelpButton } from "@/components/mail/keyboard-shortcuts-help";
import { useKeyboardShortcutsHelpStore } from "@/stores/keyboard-shortcuts-help-store";

export default function KeyboardShortcutsSettingsPage() {
  const openHelp = useKeyboardShortcutsHelpStore((s) => s.openHelp);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Keyboard Shortcuts</h1>
        <HelpButton onClick={openHelp} />
      </div>
      <div className="rounded-xl border border-[#242427] bg-[#121214] p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          View All Shortcuts
        </h2>
        <p className="text-sm text-[#A1A1AA]">
          Click the help button above or press <kbd className="rounded border border-[#242427] bg-[#1D1D20] px-2 py-1 font-mono text-[#C49B66]">Ctrl+/</kbd> to view all available keyboard shortcuts.
        </p>
      </div>
    </div>
  );
}
