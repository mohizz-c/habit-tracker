const { currentStreak, bestStreak, completionRate, addDays, isDateKey } = require('../src/services/streakService');
const AchievementFactory = require('../src/services/achievementFactory');

describe('streakService', () => {
  const today = '2026-03-10';
  test('isDateKey validates real dates only', () => {
    expect(isDateKey('2026-03-10')).toBe(true);
    expect(isDateKey('2026-13-40')).toBe(false);
    expect(isDateKey('hello')).toBe(false);
  });
  test('addDays crosses month boundaries', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('currentStreak counts consecutive days ending today', () => {
    expect(currentStreak(['2026-03-10', '2026-03-09', '2026-03-08'], today)).toBe(3);
  });
  test('an un-ticked today does not break yesterday\'s streak', () => {
    expect(currentStreak(['2026-03-09', '2026-03-08'], today)).toBe(2);
  });
  test('a gap resets the streak', () => {
    expect(currentStreak(['2026-03-10', '2026-03-07'], today)).toBe(1);
    expect(currentStreak(['2026-03-05'], today)).toBe(0);
  });
  test('bestStreak finds the longest run', () => {
    expect(bestStreak(['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-10', '2026-01-11'])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });
  test('completionRate is a percentage of the window', () => {
    const dates = Array.from({ length: 15 }, (_, i) => addDays(today, -i));
    expect(completionRate(dates, today, 30)).toBe(50);
  });
});

describe('AchievementFactory.evaluate', () => {
  const today = '2026-03-10';
  const habit = (dates, archived = false) => ({ completedDates: dates, archived });
  test('no habits earns nothing', () => {
    expect(AchievementFactory.evaluate([], today)).toEqual([]);
  });
  test('first habit and first check-in', () => {
    const keys = AchievementFactory.evaluate([habit(['2026-03-10'])], today);
    expect(keys).toEqual(expect.arrayContaining(['first_habit', 'first_checkin']));
    expect(keys).not.toContain('streak_3');
  });
  test('7-day streak earns streak badges', () => {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
    const keys = AchievementFactory.evaluate([habit(dates)], today);
    expect(keys).toEqual(expect.arrayContaining(['streak_3', 'streak_7']));
    expect(keys).not.toContain('streak_30');
  });
  test('perfect day needs 2+ active habits all done today', () => {
    expect(AchievementFactory.evaluate([habit([today]), habit([today])], today)).toContain('perfect_day');
    expect(AchievementFactory.evaluate([habit([today])], today)).not.toContain('perfect_day');
  });
  test('catalog exposes every badge with an icon', () => {
    AchievementFactory.catalog().forEach(b => { expect(b.key && b.title && b.icon).toBeTruthy(); });
  });
});
