Feature: Post-deploy check compose
  As a deployment pipeline
  I want the compose check to pass on production
  So that the interface is verified as operational

  @AC1
  Scenario: Post-deploy check "compose" passes on production
    Given the production environment is deployed with commit 3a1602e3d6f2
    When the post-deploy check "compose" runs
    Then the check expects the element with locator "compose" to be visible
