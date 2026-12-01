import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmailListToolbar } from "@/components/mail/parts/email-list/email-list-toolbar";

describe("EmailListToolbar (#1375)", () => {
  it("no longer shows the Focus Inbox block", () => {
    render(
      <EmailListToolbar
        searchRef={createRef<HTMLInputElement>()}
        searchQuery=""
        setSearchQuery={vi.fn()}
        sortBy="date"
        setSortBy={vi.fn()}
        filterType="all"
        setFilterType={vi.fn()}
        loading={false}
        onManualRefresh={vi.fn()}
        newEmailsCount={0}
        acknowledgeNewEmails={vi.fn()}
        hasSelection={false}
        selectedCount={0}
        bulkAction={vi.fn()}
        clearSelection={vi.fn()}
        showSelectAll={false}
        allSelected={false}
        onSelectAll={vi.fn()}
        visibleCount={0}
      />
    );
    expect(screen.getByPlaceholderText("Search mail...")).toBeTruthy();
    expect(screen.queryByText("Focus Inbox")).toBeNull();
    expect(screen.queryByText("Signal trié IA")).toBeNull();
  });
});
