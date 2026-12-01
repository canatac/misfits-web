Feature: External account flow - User-friendly error messaging for provider catalogue failures
  As a user attempting to connect external accounts
  I want clear, actionable error messages when the provider catalogue fails
  So that I understand what went wrong and can take appropriate action

  Scenario: Display user-friendly error message when provider catalogue request fails with HTTP 500
    @AC1 @AC2
    Given the user is on the external account connection screen
    When the /api/external-accounts/oauth2/providers endpoint returns HTTP 500
    Then the error message should be user-friendly and actionable
    And the message should explain what went wrong in plain language
    And the message should suggest next steps like "Please try again later" or "Contact support if this persists"

  Scenario: Display localized error messages based on user locale
    @AC4
    Given the user is on the external account connection screen
    And the user's locale is set to French
    When the /api/external-accounts/oauth2/providers endpoint returns an error
    Then the error message should be displayed in French
    
    Given the user is on the external account connection screen
    And the user's locale is set to English
    When the /api/external-accounts/oauth2/providers endpoint returns an error
    Then the error message should be displayed in English

  Scenario: Error state UI includes a retry button
    @AC5
    Given the user is on the external account connection screen
    When the /api/external-accounts/oauth2/providers endpoint returns an error
    Then the error state UI should include a retry button
    And the retry button should call the reload function when clicked

  Scenario: Screen reader announces error state changes
    @AC6
    Given the user is on the external account connection screen
    And a screen reader is active
    When the /api/external-accounts/oauth2/providers endpoint returns an error
    Then the screen reader should announce the error state change via aria-live region
    And the error message should be accessible to screen readers