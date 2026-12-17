import { dayPart, fmtHour, isOpenNow, isSuggestable, mealKey, mealPromptDecision } from './meals';

describe('mealKey', () => {
  it.each([
    [6, 'breakfast'],
    [10.99, 'breakfast'],
    [11, 'lunch'],
    [14.99, 'lunch'],
    [15, 'snack'],
    [17.99, 'snack'],
    [18, 'dinner'],
    [22.99, 'dinner'],
    [23, 'late'],
    [0, 'late'],
    [5.99, 'late'],
  ] as const)('%p h -> %s', (hour, meal) => {
    expect(mealKey(hour)).toBe(meal);
  });
});

describe('dayPart and fmtHour', () => {
  it('names the part of the day', () => {
    expect(dayPart(8)).toBe('Manhã');
    expect(dayPart(13)).toBe('Tarde');
    expect(dayPart(20)).toBe('Noite');
    expect(dayPart(2)).toBe('Madrugada');
  });

  it('formats decimal hours', () => {
    expect(fmtHour(11.75)).toBe('11:45');
    expect(fmtHour(8)).toBe('08:00');
  });
});

describe('isOpenNow', () => {
  // 2026-12-14 is a Monday.
  const monday = (h: number, m = 0) => new Date(2026, 11, 14, h, m);
  const sunday = (h: number, m = 0) => new Date(2026, 11, 13, h, m);
  const lunchOnly = {
    periods: [{ open: { day: 1, hour: 11, minute: 30 }, close: { day: 1, hour: 15, minute: 0 } }],
  };

  it('is null when hours are unknown', () => {
    expect(isOpenNow(undefined, monday(12))).toBeNull();
    expect(isOpenNow({ raw: 'Mo-Fr 08:00-18:00' }, monday(12))).toBeNull();
  });

  it('handles always-open places', () => {
    expect(isOpenNow({ always: true }, monday(3))).toBe(true);
    expect(isOpenNow({ periods: [{ open: { day: 0, hour: 0, minute: 0 } }] }, monday(3))).toBe(
      true,
    );
  });

  it('respects open and close times', () => {
    expect(isOpenNow(lunchOnly, monday(11, 29))).toBe(false);
    expect(isOpenNow(lunchOnly, monday(11, 30))).toBe(true);
    expect(isOpenNow(lunchOnly, monday(14, 59))).toBe(true);
    expect(isOpenNow(lunchOnly, monday(15))).toBe(false);
    expect(isOpenNow(lunchOnly, sunday(12))).toBe(false);
  });

  it('handles periods that cross midnight and the end of the week', () => {
    const saturdayNight = {
      periods: [{ open: { day: 6, hour: 22, minute: 0 }, close: { day: 0, hour: 2, minute: 0 } }],
    };
    expect(isOpenNow(saturdayNight, sunday(1))).toBe(true);
    expect(isOpenNow(saturdayNight, sunday(2))).toBe(false);
    expect(isOpenNow(saturdayNight, new Date(2026, 11, 12, 23))).toBe(true);
  });

  it('only rules out places known to be closed', () => {
    expect(isSuggestable({}, monday(12))).toBe(true);
    expect(isSuggestable({ hours: lunchOnly }, monday(12))).toBe(true);
    expect(isSuggestable({ hours: lunchOnly }, monday(20))).toBe(false);
  });
});

describe('mealPromptDecision', () => {
  it('shows the card when the period changes', () => {
    expect(mealPromptDecision({ hour: 11, lastMeal: 'breakfast' })).toEqual({
      action: 'show',
      meal: 'lunch',
    });
  });

  it('waits while the period is the same', () => {
    expect(mealPromptDecision({ hour: 12, lastMeal: 'lunch' })).toEqual({ action: 'wait' });
  });

  it('waits until 35 minutes before the learned hour', () => {
    const base = { lastMeal: 'breakfast' as const, learnedHour: 13 };
    expect(mealPromptDecision({ ...base, hour: 12.4 }).action).toBe('wait');
    expect(mealPromptDecision({ ...base, hour: 12 + 25 / 60 }).action).toBe('show');
  });

  it('skips breakfast for users who eat at the hotel or skip it', () => {
    expect(mealPromptDecision({ hour: 8, lastMeal: 'late', skipsBreakfast: true })).toEqual({
      action: 'skip',
      meal: 'breakfast',
    });
  });

  it('stays quiet when food alerts are off', () => {
    expect(mealPromptDecision({ hour: 19, lastMeal: null, foodAlertsEnabled: false })).toEqual({
      action: 'wait',
    });
  });
});
