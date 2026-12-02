Feature: Accessibility lang attribute on html element
  As a user relying on screen readers
  I want the html element to have a proper lang attribute
  So that the page language is correctly identified for accessibility

  Scenario: html element includes lang attribute dynamically set based on user locale
    Given the user locale is set to "fr"
    When the page is rendered
    Then the html element should have a lang attribute set to "fr"
    And the lang attribute should be present on the html element

  Scenario: Default lang is set to 'en' as fallback
    Given the user locale is not set or is unsupported
    When the page is rendered
    Then the html element should have a lang attribute set to "en"
    And the lang attribute should be present on the html element

  Scenario: Test verifies lang attribute is present and correct for both French and English locales
    Given the user locale is set to "en"
    When the page is rendered
    Then the html element should have a lang attribute set to "en"
    And the lang attribute should be present on the html element

    Given the user locale is set to "fr"
    When the page is rendered
    Then the html element should have a lang attribute set to "fr"
    And the lang attribute should be present on the html element