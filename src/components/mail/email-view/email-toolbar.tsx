"use client";

import {
  Star,
  Reply,
  ReplyAll,
  Forward,
  Archive,
  Trash2,
  MoreHorizontal,
  MailOpen,
  Sparkles,
  Search,
  BellPlus,
  BookOpen,
} from "lucide-react";
import { ImmersiveReadingButton } from "../immersive-reading";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface EmailToolbarProps {
  isStarred: boolean;
  isFollowUp: boolean;
  onArchive: () => void;
  onDelete: () => void;
  onMarkUnread: () => void;
  onReply: () => void;
  onReplyAll: () => void;
  onForward: () => void;
  onToggleStar: () => void;
  onToggleFollowUp: () => void;
  onHermesSummarize: () => void;
  onHermesReplyDraft: () => void;
  onHermesTranslate: () => void;
  onHermesTodos: () => void;
  onFindInPage: () => void;
  isReadingActive: boolean;
  onToggleReadingMode: () => void;
}

export function EmailToolbar({
  isStarred,
  isFollowUp,
  onArchive,
  onDelete,
  onMarkUnread,
  onReply,
  onReplyAll,
  onForward,
  onToggleStar,
  onToggleFollowUp,
  onHermesSummarize,
  onHermesReplyDraft,
  onHermesTranslate,
  onHermesTodos,
  onFindInPage,
  isReadingActive,
  onToggleReadingMode,
}: EmailToolbarProps) {
  // pr-14: the room of the close button that MailWorkspace puts over the corner.
  // Under 1024 px the labels are hidden and the secondary actions are in "More".
  return (
    <div className="flex items-center gap-1 border-b border-[#242427] bg-[#121214] py-2 pr-14 pl-3">
      <div className="mr-2 hidden rounded-lg border border-[#242427] bg-[#0A0A0B] px-2 py-1 font-mono text-[10px] text-[#C49B66] 2xl:block">
        Focus reader
      </div>
      <Button variant="ghost" size="icon" onClick={onArchive} aria-label="Archive">
        <Archive className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete">
        <Trash2 className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onMarkUnread}
        className="hidden lg:inline-flex"
        aria-label="Mark as unread"
      >
        <MailOpen className="h-4 w-4" />
      </Button>
      <Separator orientation="vertical" className="mx-1 hidden h-6 lg:block" />
      <Button
        variant="ghost"
        size="sm"
        className={cn("hidden gap-1.5 lg:inline-flex", isFollowUp && "text-[var(--color-warning-500)]")}
        onClick={onToggleFollowUp}
        aria-label={isFollowUp ? "Remove follow-up" : "Mark as follow-up"}
        data-testid="email-followup-toggle"
      >
        <BellPlus className="h-4 w-4" />
        {isFollowUp ? "Following" : "Follow"}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onReply}
        className="gap-1.5"
        aria-label="Reply"
      >
        <Reply className="h-4 w-4" />
        <span className="hidden 2xl:inline">Reply</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onReplyAll}
        className="gap-1.5"
        aria-label="Reply All"
      >
        <ReplyAll className="h-4 w-4" />
        <span className="hidden 2xl:inline">Reply All</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onForward}
        className="gap-1.5"
        aria-label="Forward"
      >
        <Forward className="h-4 w-4" />
        <span className="hidden 2xl:inline">Forward</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            aria-label="Demander à Hermes"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden 2xl:inline">Demander à Hermes</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Actions Hermes</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onHermesSummarize}>Résumer</DropdownMenuItem>
          <DropdownMenuItem onClick={onHermesReplyDraft}>
            Proposer réponse
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onHermesTranslate}>Traduire</DropdownMenuItem>
          <DropdownMenuItem onClick={onHermesTodos}>Extraire TODO</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ImmersiveReadingButton
        onClick={onToggleReadingMode}
        isActive={isReadingActive}
        className="hidden lg:block"
        data-testid="reading-mode-toggle"
      />
      <Button
        variant="ghost"
        size="icon"
        onClick={onFindInPage}
        className="hidden lg:inline-flex"
        aria-label="Find in email"
        data-testid="find-in-page-button"
      >
        <Search className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleStar}
        className="hidden lg:inline-flex"
        aria-label={isStarred ? "Unstar" : "Star"}
      >
        <Star
          className={cn(
            "h-4 w-4",
            isStarred
              ? "fill-[var(--color-warning-500)] text-[var(--color-warning-500)]"
              : ""
          )}
        />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onToggleStar} className="lg:hidden">
            <Star className="mr-2 h-4 w-4" />
            {isStarred ? "Unstar" : "Star"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onFindInPage} className="lg:hidden">
            <Search className="mr-2 h-4 w-4" />
            Find in email
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onToggleReadingMode} className="lg:hidden">
            <BookOpen className="mr-2 h-4 w-4" />
            Mode lecture
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onToggleFollowUp}>
            <BellPlus className="mr-2 h-4 w-4" />
            {isFollowUp ? "Remove follow-up" : "Mark as follow-up"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onMarkUnread}>
            <MailOpen className="mr-2 h-4 w-4" />
            Mark as unread
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onArchive}>
            <Archive className="mr-2 h-4 w-4" />
            Archive
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={onDelete}
            className="text-[var(--color-danger-500)]"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
