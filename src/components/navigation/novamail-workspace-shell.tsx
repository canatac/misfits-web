"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ChatPanel } from "@/components/mail/chat-panel";
import { TerminalConsole } from "@/components/mail/terminal-console";
import { VscodeLayoutControls } from "@/components/mail/vscode-layout-controls";
import { AppRail } from "@/components/navigation/app-rail";
import {
  MobileTabBar,
  MobileTabBarSpacer,
} from "@/components/navigation/mobile-tab-bar";
import { NovamailShellHeader } from "@/components/navigation/novamail-shell-header";
import { WorkspaceBuildFooter } from "@/components/navigation/workspace-build-footer";
import { useChatStore } from "@/stores/chat-store";
import { useMailLayoutStore } from "@/stores/mail-layout-store";

interface NovamailWorkspaceShellProps {
  children: ReactNode;
  contentClassName?: string;
  /**
   * The page fills the visible height instead of growing with its content,
   * so a page that scrolls inside itself (the composer) keeps its bottom
   * on screen (#1381).
   */
  fill?: boolean;
}

export function NovamailWorkspaceShell({
  children,
  contentClassName,
  fill = false,
}: NovamailWorkspaceShellProps) {
  const router = useRouter();

  const [activeVibe, setActiveVibe] = useState("Formal");

  const hydrated = useMailLayoutStore((s) => s.hydrated);
  // Outside /mail there are no folders: the sidebar control pins the rail.
  const railPinned = useMailLayoutStore((s) => s.railPinned);
  const toggleRailPinned = useMailLayoutStore((s) => s.toggleRailPinned);
  const desktopHeaderOpen = useMailLayoutStore((s) => s.desktopHeaderOpen);
  const toggleDesktopHeader = useMailLayoutStore((s) => s.toggleDesktopHeader);
  const desktopConsoleOpen = useMailLayoutStore((s) => s.desktopConsoleOpen);
  const setDesktopConsoleOpen = useMailLayoutStore(
    (s) => s.setDesktopConsoleOpen
  );
  const toggleDesktopConsole = useMailLayoutStore(
    (s) => s.toggleDesktopConsole
  );
  const desktopChatOpen = useMailLayoutStore((s) => s.desktopChatOpen);
  const setDesktopChatOpen = useMailLayoutStore((s) => s.setDesktopChatOpen);
  const setChatOpen = useChatStore((s) => s.setOpen);

  const toggleRightPanel = () => {
    const next = !desktopChatOpen;
    setDesktopChatOpen(next);
    setChatOpen(next);
  };

  if (!hydrated) {
    return <div className="min-h-screen bg-[#09090B]" />;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#09090B] text-[#E4E4E7]">
      {desktopHeaderOpen && (
        <NovamailShellHeader
          onOpenSearch={() => router.push("/mail")}
          isSidebarCollapsed={!railPinned}
          onToggleSidebar={toggleRailPinned}
          isHeaderCollapsed={!desktopHeaderOpen}
          onToggleHeader={toggleDesktopHeader}
          isBottomConsoleOpen={desktopConsoleOpen}
          onToggleBottomConsole={toggleDesktopConsole}
          isRightPanelOpen={desktopChatOpen}
          onToggleRightPanel={toggleRightPanel}
          activeVibe={activeVibe}
          onChangeVibe={setActiveVibe}
        />
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {!desktopHeaderOpen && (
          <div className="absolute top-3 right-3 z-30 hidden lg:block">
            <VscodeLayoutControls
              isSidebarCollapsed={!railPinned}
              onToggleSidebar={toggleRailPinned}
              isHeaderCollapsed={!desktopHeaderOpen}
              onToggleHeader={toggleDesktopHeader}
              isBottomConsoleOpen={desktopConsoleOpen}
              onToggleBottomConsole={toggleDesktopConsole}
              isRightPanelOpen={desktopChatOpen}
              onToggleRightPanel={toggleRightPanel}
            />
          </div>
        )}

        <AppRail onCompose={() => router.push("/compose")} />

        <main
          className={cn(
            "flex-1 overflow-y-auto p-4 transition-[padding] duration-200 md:p-6",
            contentClassName,
            desktopConsoleOpen && "pb-[18rem]"
          )}
        >
          <div
            data-testid="workspace-content"
            className={cn(
              "mx-auto flex w-full max-w-[1920px] flex-col",
              fill ? "h-full" : "min-h-full"
            )}
          >
            <div className={cn("flex-1", fill && "min-h-0")}>{children}</div>
            <WorkspaceBuildFooter />
            <MobileTabBarSpacer />
          </div>
        </main>

        <div
          className={cn(
            "hidden h-full shrink-0 overflow-hidden border-l border-[#202024] bg-[#101012]/90 shadow-2xl transition-all duration-200 ease-out lg:block",
            desktopChatOpen ? "lg:w-[34rem]" : "lg:w-0"
          )}
        >
          {desktopChatOpen && (
            <ChatPanel
              layout="docked"
              onRequestClose={() => {
                setDesktopChatOpen(false);
                setChatOpen(false);
              }}
            />
          )}
        </div>
      </div>

      <TerminalConsole
        isOpen={desktopConsoleOpen}
        onClose={() => setDesktopConsoleOpen(false)}
      />
      <MobileTabBar />
    </div>
  );
}
