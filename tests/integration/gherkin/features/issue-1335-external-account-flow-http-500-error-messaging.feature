Feature: External account flow HTTP 500 error user-friendly messaging
  As a user trying to add external accounts
  I want to see a user-friendly error message when the provider catalogue request fails with HTTP 500
  So that I understand the issue and know how to proceed

  Scenario: User-friendly error message for HTTP 500 during provider catalogue fetch
    Given the user attempts to add an external account
    When the provider catalogue request fails with HTTP 500
    Then the error message should explain the service is temporarily unavailable
    And the error message should suggest retrying later
    And the error state should show a clear "Retry" button
    And the loading state should be properly indicated during the fetch
    And the error messages should be accessible to screen readers
    @AC1 @AC2 @AC3 @AC4 @AC5