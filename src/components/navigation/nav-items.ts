/**
 * The one navigation list (#1377, AC1): the desktop rail, the mobile tabs
 * and the mobile « Plus » sheet all read it.
 */
import type { ComponentType } from "react";
import {
  BookOpen,
  Calendar,
  Folder,
  Languages,
  LayoutDashboard,
  Mail,
  Newspaper,
  Settings,
  ShieldCheck,
} from "lucide-react";

export interface NavItem {
  id: string;
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Prefix that marks the item active; defaults to href. */
  matchPrefix?: string;
  /** Where the desktop rail shows it. */
  rail: "main" | "bottom";
  /** Where mobile shows it: a bottom tab, or the « Plus » sheet. */
  mobile: "tab" | "more";
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "mail", href: "/mail", label: "Mail", icon: Mail, rail: "main", mobile: "tab" },
  { id: "calendar", href: "/calendar", label: "Agenda", icon: Calendar, rail: "main", mobile: "tab" },
  { id: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, rail: "main", mobile: "tab" },
  { id: "files", href: "/files", label: "Fichiers", icon: Folder, rail: "main", mobile: "more" },
  { id: "newsletters", href: "/newsletters", label: "Newsletters", icon: Newspaper, rail: "main", mobile: "more" },
  { id: "translation", href: "/translation", label: "Traduction", icon: Languages, rail: "main", mobile: "more" },
  { id: "docs", href: "/docs", label: "Docs", icon: BookOpen, rail: "bottom", mobile: "more" },
  {
    id: "settings",
    href: "/settings/accounts",
    matchPrefix: "/settings",
    label: "Paramètres",
    icon: Settings,
    rail: "bottom",
    mobile: "more",
  },
  { id: "admin", href: "/admin", label: "Admin", icon: ShieldCheck, rail: "bottom", mobile: "more" },
];

export const COMPOSE_LABEL = "Écrire";
export const LOGOUT_LABEL = "Déconnexion";
export const MORE_LABEL = "Plus";

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  const prefix = item.matchPrefix ?? item.href;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function navItemsFor<K extends "rail" | "mobile">(
  key: K,
  value: NavItem[K]
): NavItem[] {
  return NAV_ITEMS.filter((item) => item[key] === value);
}
