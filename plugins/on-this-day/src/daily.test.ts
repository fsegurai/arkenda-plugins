import { describe, expect, test } from 'bun:test';
import { DAILY_FORMATS, dailyTitle, parseDailyTitle } from './daily';

describe('daily-note titles', () => {
  test('every format writes and reads back the same day', () => {
    for (const format of DAILY_FORMATS) {
      const title = dailyTitle('2025-03-04', format);
      expect(title).not.toBeNull();
      expect(parseDailyTitle(title as string, format)).toBe('2025-03-04');
    }
  });

  test('the titles Arkenda writes', () => {
    const titles = DAILY_FORMATS.map((format) => dailyTitle('2025-03-04', format));
    expect(titles).toEqual(['20250304', '2025-03-04', '04-03-2025', '03-04-2025', '04.03.2025', '2025.03.04']);
  });

  test('a title that is not exactly a real date of the format is not a daily note', () => {
    expect(parseDailyTitle('20250230', 'YYYYMMDD')).toBeNull();
    expect(parseDailyTitle('2025-03-04', 'YYYYMMDD')).toBeNull();
    expect(parseDailyTitle('Meeting 20250304', 'YYYYMMDD')).toBeNull();
    expect(parseDailyTitle('20250304 notes', 'YYYYMMDD')).toBeNull();
    expect(parseDailyTitle('31-02-2025', 'DD-MM-YYYY')).toBeNull();
    expect(parseDailyTitle('2025x03x04', 'YYYY.MM.DD')).toBeNull();
  });

  test('day and month order follow the format', () => {
    expect(parseDailyTitle('04-03-2025', 'DD-MM-YYYY')).toBe('2025-03-04');
    expect(parseDailyTitle('04-03-2025', 'MM-DD-YYYY')).toBe('2025-04-03');
  });

  test('a key that is not a day has no title', () => {
    expect(dailyTitle('2025-02-30', 'YYYYMMDD')).toBeNull();
  });
});
