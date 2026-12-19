import { describe, expect, it } from 'vitest';
import { TRANSITIONS, formatDuration } from '../format.js';
import { ApiError } from '../api.js';

describe('formatDuration', () => {
  it('handles null, minutes and hours', () => {
    expect(formatDuration(null)).toBe('n/a');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(135)).toBe('2 h 15 min');
  });
});

describe('TRANSITIONS', () => {
  it('lets a resolved incident only be reopened', () => {
    expect(TRANSITIONS.resolved).toEqual(['open']);
  });
});

describe('ApiError.fieldErrors', () => {
  it('maps validation details to a field -> message object', () => {
    const err = new ApiError(400, 'Validation failed', [{ field: 'title', message: 'too short' }]);
    expect(err.fieldErrors).toEqual({ title: 'too short' });
  });
});
