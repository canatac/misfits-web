Feature: Keyboard shortcuts help panel
  As a user
  I want to access a help panel listing all keyboard shortcuts
  So that I can discover and use them efficiently

  @AC1
  Scenario: Ctrl+/ opens keyboard shortcuts help panel
    Given the user is on any screen of the application
    When the user presses Ctrl+/ key combination
    Then the keyboard shortcuts help panel should be visible

  @AC2
  Scenario: Panel lists all available shortcuts grouped by context
    Given the keyboard shortcuts help panel is open
    When the user views the panel content
    Then the panel should display all available shortcuts
    And the shortcuts should be grouped by context (inbox, compose, settings)

  @AC3
  Scenario: Search/filter shortcuts functionality
    Given the keyboard shortcuts help panel is open
    When the user types "compose" in the search/filter input
    Then only shortcuts related to compose context should be visible
    And shortcuts for inbox and settings should be hidden

  @AC4
  Scenario: ESC closes the panel
    Given the keyboard shortcuts help panel is open
    When the user presses ESC key
    Then the keyboard shortcuts help panel should be closed

  @AC5
  Scenario: Accessible from settings menu
    Given the user is on the settings screen
    When the user clicks on "Keyboard Shortcuts" option in the settings menu
    Then the keyboard shortcuts help panel should be visible

  @AC6
  Scenario: Preference persists across sessions
    Given the user has previously opened the keyboard shortcuts help panel
    When the user closes and reopens the application
    And navigates to any screen
    And presses Ctrl+/ key combination
    Then the keyboard shortcuts help panel should be visible