"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { X, Search, HelpCircle } from "lucide-react";
import { useKeyboardShortcutsHelpStore } from "@/stores/keyboard-shortcuts-help-store";
import { DEFAULT_BINDINGS, type ShortcutBinding } from "@/lib/shortcuts";

interface KeyboardShortcutsHelpProps {
  open?: boolean;
  onClose?: () => void;
}

const FRENCH_LABELS: Record<string, string> = {
  "Compose new email": "Composer",
  "Reply to email": "Répondre",
  "Archive email": "Archiver",
  "Delete email": "Supprimer",
  "Star/Pin email": "Épingler",
  "Snooze email": "Reporter",
  "Next email": "Suivant",
  "Previous email": "Précédent",
  "Search emails": "Rechercher",
  "Send email": "Envoyer",
  "Undo last action": "Annuler",
  "Select all emails": "Tout sélectionner",
  "Toggle sidebar": "Basculer la barre latérale",
  "Toggle chat": "Basculer le chat",
};

function bindingToDisplay(binding: ShortcutBinding) {
  const category = binding.action === "search" ? "Recherche" : binding.category;
  return {
    key: binding.shortcut,
    label: FRENCH_LABELS[binding.label] ?? binding.label,
    category: category,
  };
}

function getAllShortcuts(): Array<{ key: string; label: string; category: string }> {
  const bindings = [...DEFAULT_BINDINGS];
  const shortcuts = bindings.map(bindingToDisplay);
  shortcuts.push(
    { key: "Ctrl+B", label: "Basculer la barre latérale", category: "Affichage" },
    { key: "Ctrl+J", label: "Basculer le chat", category: "Affichage" }
  );
  return shortcuts;
}

const CATEGORY_LABELS: Record<string, string> = {
  Navigation: "Navigation",
  Compose: "Composition",
  Actions: "Actions",
  Recherche: "Recherche",
  Affichage: "Affichage",
};

function getFrenchCategory(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export const KeyboardShortcutsHelp: React.FC<KeyboardShortcutsHelpProps> = ({
  open: controlledOpen,
  onClose: externalOnClose,
}) => {
  const { isOpen: storeOpen, closeHelp, openHelp } = useKeyboardShortcutsHelpStore();
  const isOpen = controlledOpen !== undefined ? controlledOpen : storeOpen;
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const allShortcuts = useMemo(() => getAllShortcuts(), []);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery("");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (controlledOpen !== undefined) {
          externalOnClose?.();
        } else {
          closeHelp();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    searchRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeHelp, externalOnClose, controlledOpen]);

  const filteredShortcuts = useMemo(() => {
    if (!searchQuery.trim()) return allShortcuts;
    const query = searchQuery.toLowerCase();
    return allShortcuts.filter(
      (s) =>
        s.label.toLowerCase().includes(query) ||
        s.key.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query)
    );
  }, [searchQuery, allShortcuts]);

  const categories = useMemo(() => {
    const cats = [...new Set(filteredShortcuts.map((s) => s.category))];
    return cats.map(getFrenchCategory);
  }, [filteredShortcuts]);

  const handleClose = () => {
    if (controlledOpen !== undefined) {
      externalOnClose?.();
    } else {
      closeHelp();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Raccourcis clavier"
      data-testid="keyboard-shortcuts-help"
    >
      <div
        className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto bg-[#121214] border border-[#242427] rounded-2xl shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Raccourcis clavier</h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg bg-[#1D1D20] border border-[#242427] text-[#A1A1AA] hover:text-white hover:border-[#C49B66]/40 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrer les raccourcis..."
            aria-label="Filtrer les raccourcis"
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#0A0A0B] border border-[#242427] text-sm text-white placeholder-[#71717A] outline-none focus:border-[#C49B66]/40"
          />
        </div>

        <div className="space-y-6">
          {categories.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#71717A]">
              Aucun raccourci trouvé pour &quot;{searchQuery}&quot;
            </div>
          ) : (
            categories.map((category) => (
              <div key={category}>
                <h3 className="text-xs font-semibold text-[#C49B66] uppercase tracking-wider mb-3">
                  {category}
                </h3>
                <div className="space-y-2">
                  {filteredShortcuts
                    .filter((s) => getFrenchCategory(s.category) === category)
                    .map((s) => (
                      <div
                        key={s.key}
                        className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#0A0A0B] border border-[#242427]"
                      >
                        <span className="text-sm text-[#E0E0E0]">{s.label}</span>
                        <span className="px-2 py-1 rounded bg-[#1D1D20] text-[#C49B66] font-mono text-xs border border-[#242427]">
                          {s.key}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[#242427]">
          <p className="text-xs text-[#71717A] text-center">
            Appuyez sur{" "}
            <span className="px-1.5 py-0.5 rounded bg-[#1D1D20] text-[#C49B66] font-mono border border-[#242427]">
              Ctrl + /
            </span>{" "}
            pour ouvrir cette aide à tout moment.{" "}
            <a
              href="/docs/USAGE.md"
              target="_blank"
              rel="noreferrer"
              className="text-[#C49B66] underline underline-offset-2 hover:text-white"
            >
              Documentation complète
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export function HelpButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="p-2 rounded-lg bg-[#1D1D20] border border-[#242427] text-[#71717A] hover:text-[#C49B66] hover:border-[#C49B66]/40 transition-colors"
      aria-label="Aide raccourcis clavier"
      title="Raccourcis clavier (Ctrl+/)"
      data-testid="help-button"
    >
      <HelpCircle className="h-4 w-4" />
    </button>
  );
}

export default KeyboardShortcutsHelp;