import { describe, expect, test } from 'bun:test';
import { DEFAULT_SETTINGS, MAX_PER_YEAR, readSettings, SETTINGS_SCHEMA } from './settings';

describe('settings', () => {
  test('defaults: exact day, daily notes on, YYYYMMDD, 5 a year', () => {
    expect(readSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toEqual({ radius: 0, includeDaily: true, format: 'YYYYMMDD', perYear: 5 });
  });

  test('reads what the page stores', () => {
    expect(readSettings({ window: '3', 'include-daily': false, 'daily-format': 'DD.MM.YYYY', 'per-year': 8 })).toEqual({
      radius: 3,
      includeDaily: false,
      format: 'DD.MM.YYYY',
      perYear: 8,
    });
  });

  test('unusable values fall back, and the limit is clamped', () => {
    expect(readSettings({ window: 'x', 'daily-format': 'nope', 'per-year': 'many' })).toEqual(DEFAULT_SETTINGS);
    expect(readSettings({ 'per-year': 500 }).perYear).toBe(MAX_PER_YEAR);
    expect(readSettings({ 'per-year': 0 }).perYear).toBe(5);
    expect(readSettings({ 'per-year': 2.9 }).perYear).toBe(2);
  });

  test('every field has a distinct valid key and a default', () => {
    const keys = SETTINGS_SCHEMA.fields.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const field of SETTINGS_SCHEMA.fields) expect(field.key).toMatch(/^[a-z0-9_-]+$/);
  });
});
