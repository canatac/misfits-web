"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { NovamailWorkspaceShell } from "@/components/navigation/novamail-workspace-shell";

// The OAuth2 return page stays bare: it only exchanges the code and
// sends the user back (#1378, AC1).
const BARE_PATHS = ["/settings/accounts/oauth2/callback"];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  if (BARE_PATHS.some((p) => pathname.startsWith(p))) return children;
  return (
    <NovamailWorkspaceShell contentClassName="p-4 md:p-6">
      <div className="mx-auto w-full max-w-[1200px] space-y-4">{children}</div>
    </NovamailWorkspaceShell>
  );
}
