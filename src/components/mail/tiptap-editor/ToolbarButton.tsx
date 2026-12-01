"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Bold } from "lucide-react";

export function ToolbarButton({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  onClick,
}: {
  icon: typeof Bold;
  label: string;
  /** Shown in the tooltip on desktop only: no keyboard on mobile (#1381). */
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "h-8 w-8",
            active && "bg-[var(--color-accent)] text-[var(--color-accent-fg)]"
          )}
          aria-label={label}
          aria-keyshortcuts={shortcut?.replace("Ctrl", "Control")}
          aria-pressed={active}
        >
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {label}
        {shortcut && (
          <span className="hidden lg:inline" data-testid="toolbar-shortcut">
            {" "}({shortcut})
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
