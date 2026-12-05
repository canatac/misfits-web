Feature: Composer missing attachment warning
  As a user composing an email
  I want to be warned when I mention attachments but forget to attach files
  So that I don't confuse recipients

  @AC1
  Scenario: Warning appears when body contains attachment keywords but no attachments are present
    Given I am composing a new email
    And I have typed "Please find the attachment" in the body
    And I have not attached any files
    When I attempt to send the email
    Then a warning should appear indicating missing attachments

  @AC2
  Scenario: Warning is displayed before send and can be dismissed by user
    Given I am composing a new email
    And I have typed "See the attached document" in the body
    And I have not attached any files
    When I attempt to send the email
    Then a warning should appear before the send action
    And the warning should have a dismiss option
    When I dismiss the warning
    Then the warning should disappear
    And the email should not be sent

  @AC3
  Scenario: Warning includes option to attach files directly from the warning
    Given I am composing a new email
    And I have typed "I've attached the file" in the body
    And I have not attached any files
    When I attempt to send the email
    Then a warning should appear with an "Attach files" option
    When I click "Attach files" from the warning
    Then the file attachment dialog should open

  @AC4
  Scenario: Warning is accessible to screen readers
    Given I am composing a new email
    And I have typed "The attachment is included" in the body
    And I have not attached any files
    When I attempt to send the email
    Then a warning should appear with proper ARIA attributes
    And the warning text should be readable by screen readers

  @AC5
  Scenario: Warning does not block sending (user can choose to send without attachments)
    Given I am composing a new email
    And I have typed "Attachment inside" in the body
    And I have not attached any files
    When I attempt to send the email
    Then a warning should appear
    And there should be an option to send anyway
    When I confirm to send without attachments
    Then the email should be sent
