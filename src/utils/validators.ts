import type { CreateIssueInput } from '@/types';

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateIssueInput(input: CreateIssueInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title.trim() || input.title.trim().length < 6) {
    errors.title = 'Please enter a concise summary of at least 6 characters.';
  } else if (input.title.trim().length > 140) {
    errors.title = 'Title cannot exceed 140 characters.';
  }

  if (!input.description.trim() || input.description.trim().length < 15) {
    errors.description = 'Describe what happened and its impact (minimum 15 characters).';
  }

  if (!input.location_building.trim()) {
    errors.location_building = 'Select or enter the campus building or zone.';
  }

  if (!Number.isInteger(input.people_affected) || input.people_affected < 1) {
    errors.people_affected = 'Number of people affected must be at least 1.';
  } else if (input.people_affected > 50000) {
    errors.people_affected = 'Enter a realistic count (up to 50,000).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
