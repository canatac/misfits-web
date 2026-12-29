"use client";

/**
 * Mobile navigation (#1377): tabs at the bottom under 1024 px — Mail,
 * Agenda, Écrire, Dashboard, Plus. « Plus » opens a sheet with the rest.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, MoreHorizontal, SquarePen } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogoutAction } from "@/hooks/use-auth";
import {
  COMPOSE_LABEL,
  LOGOUT_LABEL,
  MORE_LABEL,
  isNavItemActive,
  navItemsFor,
} from "./nav-items";

interface MobileTabBarProps {
  /** Defaults to opening /compose. */
  onCompose?: () => void;
}

/** Room for the tab bar at the bottom of a page, so it hides no content. */
export function MobileTabBarSpacer() {
  return <div aria-hidden="true" data-testid="mobile-tab-bar-spacer" className="box-content h-16 shrink-0 pb-[env(safe-area-inset-bottom)] lg:hidden" />;
}

const tabClass = (active: boolean) =>
  cn(
    "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] transition-colors",
    active ? "text-[#C49B66]" : "text-[#A1A1AA] hover:text-white"
  );

function MoreSheet({ onClose, pathname }: { onClose: () => void; pathname: string }) {
  const logout = useLogoutAction();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[var(--z-overlay)] lg:hidden">
      <button
        type="button"
        aria-label="Fermer"
        data-testid="more-sheet-backdrop"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={MORE_LABEL}
        className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-[#242427] bg-[#121214] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-[#E4E4E7] shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#3F3F46]" />
        <div className="grid grid-cols-3 gap-2">
          {navItemsFor("mobile", "more").map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(pathname, item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border border-[#242427] bg-[#18181B] px-2 py-3 text-xs",
                  active && "border-[#C49B66]/50 text-[#C49B66]"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onClose();
              logout();
            }}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-[#242427] bg-[#18181B] px-2 py-3 text-xs text-rose-400"
          >
            <LogOut className="h-5 w-5" />
            {LOGOUT_LABEL}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MobileTabBar({ onCompose }: MobileTabBarProps) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mail, calendar, dashboard] = navItemsFor("mobile", "tab");
  const moreActive = navItemsFor("mobile", "more").some((item) =>
    isNavItemActive(pathname, item)
  );

  const tab = (item: typeof mail) => {
    const Icon = item.icon;
    const active = isNavItemActive(pathname, item);
    return (
      <Link
        key={item.id}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={tabClass(active)}
      >
        <Icon className="h-5 w-5" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[#242427] bg-[#0A0A0B]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {tab(mail)}
        {tab(calendar)}
        <button
          type="button"
          onClick={onCompose ?? (() => router.push("/compose"))}
          className={tabClass(pathname.startsWith("/compose"))}
        >
          <span className="flex h-7 w-10 items-center justify-center rounded-full bg-[#C49B66] text-[#0A0A0B]">
            <SquarePen className="h-4 w-4" />
          </span>
          <span className="truncate">{COMPOSE_LABEL}</span>
        </button>
        {tab(dashboard)}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={tabClass(moreActive)}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="truncate">{MORE_LABEL}</span>
        </button>
      </nav>
      {moreOpen && <MoreSheet pathname={pathname} onClose={() => setMoreOpen(false)} />}
    </>
  );
}
