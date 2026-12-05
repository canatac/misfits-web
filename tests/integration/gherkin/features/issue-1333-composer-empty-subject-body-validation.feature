Feature: Composer empty subject/body validation
  As a user composing an email
  I want client-side validation for empty subject and body
  So that I receive immediate feedback before backend errors occur

  @AC1
  Scenario: Prevent sending email with empty subject
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I have entered a valid body
    And I leave the subject field empty
    When I attempt to send the email
    Then the email should not be sent
    And an inline error message should appear for the subject field
    And the error message should say "Subject is required"

  @AC2
  Scenario: Prevent sending email with whitespace-only subject
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I have entered a valid body
    And I enter only whitespace in the subject field
    When I attempt to send the email
    Then the email should not be sent
    And an inline error message should appear for the subject field
    And the error message should say "Subject is required"

  @AC2
  Scenario: Prevent sending email with empty body
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I have entered a valid subject
    And I leave the body field empty
    When I attempt to send the email
    Then the email should not be sent
    And an inline error message should appear for the body field
    And the error message should say "Body is required"

  @AC2
  Scenario: Prevent sending email with whitespace-only body
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I have entered a valid subject
    And I enter only whitespace in the body field
    When I attempt to send the email
    Then the email should not be sent
    And an inline error message should appear for the body field
    And the error message should say "Body is required"

  @AC3
  Scenario: Display clear inline error messages for empty subject and body
    Given I am composing a new email in the misfits-web composer
    And I leave both subject and body fields empty
    When I attempt to send the email
    Then inline error messages should appear below both the subject and body fields
    And the subject error message should be visually associated with the subject field
    And the body error message should be visually associated with the body field

  @AC4
  Scenario: Validation provides immediate feedback on send attempt
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I leave the subject field empty
    When I click the send button
    Then the error message for the subject field should appear immediately without page reload
    And the send button should remain enabled for retry after correction

  @AC5
  Scenario: Error messages are accessible to screen readers
    Given I am composing a new email in the misfits-web composer
    And I leave the subject field empty
    When I attempt to send the email
    Then the subject field should have aria-invalid set to "true"
    And the subject field should have aria-describedby pointing to the error message element
    And the body field should have aria-invalid set to "true" if empty
    And the body field should have aria-describedby pointing to its error message element if empty

  @AC6
  Scenario: Empty subject is auto-replaced with '(No Subject)' before validation
    Given I am composing a new email in the misfits-web composer
    And I have entered a valid recipient
    And I have entered a valid body
    And I leave the subject field empty
    When I attempt to send the email
    Then the subject field should display "(No Subject)" as its value
    And the validation should still prevent sending if the body is empty
    And the validation should allow sending if both subject (now "(No Subject)") and body are non-empty