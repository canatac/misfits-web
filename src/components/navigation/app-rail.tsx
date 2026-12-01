"use client";

/**
 * Desktop navigation rail (#1377): on every page from 1024 px, apps only
 * (the mail folders stay in the /mail sidebar). Compact, with a label on
 * hover; the pin shows the labels and is remembered.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Pin, PinOff, SquarePen } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useLogoutAction } from "@/hooks/use-auth";
import { useMailLayoutStore } from "@/stores/mail-layout-store";
import {
  COMPOSE_LABEL,
  LOGOUT_LABEL,
  isNavItemActive,
  navItemsFor,
  type NavItem,
} from "./nav-items";

interface AppRailProps {
  onCompose: () => void;
}

function RailLabel({ pinned, children }: { pinned: boolean; children: ReactNode }) {
  if (pinned) return <span className="truncate text-sm">{children}</span>;
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute top-1/2 left-full z-[var(--z-tooltip)] ml-2 -translate-y-1/2 rounded-md border border-[#242427] bg-[#18181B] px-2 py-1 text-xs whitespace-nowrap text-[#E4E4E7] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

const itemClass = (pinned: boolean, active = false) =>
  cn(
    "group relative flex items-center gap-3 rounded-xl p-2.5 text-[#A1A1AA] transition-colors hover:bg-[#1D1D20] hover:text-white focus-visible:outline-2 focus-visible:outline-[#C49B66]",
    pinned ? "w-full" : "justify-center",
    active && "border border-[#C49B66]/40 bg-[#1D1D20] text-[#C49B66]"
  );

function RailLink({ item, pathname, pinned }: { item: NavItem; pathname: string; pinned: boolean }) {
  const active = isNavItemActive(pathname, item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={itemClass(pinned, active)}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <RailLabel pinned={pinned}>{item.label}</RailLabel>
    </Link>
  );
}

export function AppRail({ onCompose }: AppRailProps) {
  const pathname = usePathname() ?? "";
  const pinned = useMailLayoutStore((s) => s.railPinned);
  const toggleRailPinned = useMailLayoutStore((s) => s.toggleRailPinned);
  const logout = useLogoutAction();
  const pinLabel = pinned ? "Replier le menu" : "Épingler le menu";

  return (
    <nav
      aria-label="Navigation principale"
      data-pinned={pinned ? "true" : "false"}
      className={cn(
        "hidden shrink-0 flex-col gap-1 border-r border-[#242427] bg-[#121214] py-3 lg:flex",
        pinned ? "w-56 items-stretch px-3" : "w-16 items-center"
      )}
    >
      <button
        type="button"
        onClick={onCompose}
        aria-label={COMPOSE_LABEL}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl bg-[#C49B66] p-3 font-semibold text-[#0A0A0B] shadow-lg transition-colors hover:bg-[#b08855]",
          pinned ? "w-full" : "justify-center"
        )}
      >
        <SquarePen className="h-5 w-5 shrink-0" />
        <RailLabel pinned={pinned}>{COMPOSE_LABEL}</RailLabel>
      </button>

      <div className="mx-auto my-1 h-px w-8 bg-[#242427]" />

      {navItemsFor("rail", "main").map((item) => (
        <RailLink key={item.id} item={item} pathname={pathname} pinned={pinned} />
      ))}

      <div className="mt-auto flex flex-col gap-1">
        {navItemsFor("rail", "bottom").map((item) => (
          <RailLink key={item.id} item={item} pathname={pathname} pinned={pinned} />
        ))}
        <button
          type="button"
          onClick={toggleRailPinned}
          aria-label={pinLabel}
          aria-pressed={pinned}
          className={itemClass(pinned)}
        >
          {pinned ? <PinOff className="h-5 w-5 shrink-0" /> : <Pin className="h-5 w-5 shrink-0" />}
          <RailLabel pinned={pinned}>{pinLabel}</RailLabel>
        </button>
        <button
          type="button"
          onClick={logout}
          aria-label={LOGOUT_LABEL}
          className={cn(itemClass(pinned), "hover:text-rose-400")}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <RailLabel pinned={pinned}>{LOGOUT_LABEL}</RailLabel>
        </button>
      </div>
    </nav>
  );
}
