@issue-1330
Feature: Keyboard shortcuts help panel
  As a user
  I want to access and use the keyboard shortcuts help panel
  So that I can discover and reference all available shortcuts

  @AC1
  Scenario: Ctrl+/ opens keyboard shortcuts help panel
    Given the user is on the mail page
    When the user presses Ctrl+/
    Then the keyboard shortcuts help panel should open

  @AC2
  Scenario: Panel lists all available shortcuts grouped by context
    Given the keyboard shortcuts help panel is open
    When the user views the panel
    Then the panel should list all available shortcuts
    And the shortcuts should be grouped by context (inbox, compose, settings)

  @AC3
  Scenario: Search/filter shortcuts functionality
    Given the keyboard shortcuts help panel is open
    When the user types "compose" in the search field
    Then only shortcuts related to compose should be displayed

  @AC4
  Scenario: ESC closes the panel
    Given the keyboard shortcuts help panel is open
    When the user presses ESC
    Then the panel should close

  @AC5
  Scenario: Accessible from settings menu
    Given the user is on the settings page
    When the user clicks the help button in the keyboard shortcuts settings
    Then the keyboard shortcuts help panel should open

  @AC6
  Scenario: Preference persists across sessions
    Given the user has previously opened the keyboard shortcuts help panel
    When the user refreshes the page
    Then the panel should remain closed
    When the user opens the panel and refreshes the page
    Then the panel should remain open
