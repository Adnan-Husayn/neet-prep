import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DAILY_QUESTION_TARGET,
  DEFAULT_DAILY_STUDY_MINUTES,
  DEFAULT_TARGET_SCORE,
  defaultSettings,
  defaultTargetYear,
  initialDailyTargets,
  subjectPlanWeights,
} from './onboarding';

describe('onboarding defaults and derived targets', () => {
  it('defaults to the current year before May', () => {
    expect(defaultTargetYear(new Date(2026, 3, 15))).toBe(2026); // April
  });

  it('defaults to next year from May onward', () => {
    expect(defaultTargetYear(new Date(2026, 4, 1))).toBe(2027); // May
    expect(defaultTargetYear(new Date(2026, 8, 28))).toBe(2027); // September
  });

  it('ships sensible defaults for skippable fields', () => {
    const s = defaultSettings(new Date(2026, 8, 28));
    expect(s.targetYear).toBe(2027);
    expect(s.targetScore).toBe(DEFAULT_TARGET_SCORE);
    expect(s.dailyStudyMinutes).toBe(DEFAULT_DAILY_STUDY_MINUTES);
    expect(s.dailyQuestionTarget).toBe(DEFAULT_DAILY_QUESTION_TARGET);
    expect(s.prepLevel).toBe('intermediate');
    expect(s.setupCompleted).toBe(false);
  });

  it('derives initial dashboard targets from the settings', () => {
    const s = { ...defaultSettings(), dailyStudyMinutes: 300, dailyQuestionTarget: 150 };
    expect(initialDailyTargets(s)).toEqual({ studyMinutes: 300, questions: 150 });
  });

  it('weights lower-confidence subjects more heavily', () => {
    const weights = subjectPlanWeights({ physics: 1, chemistry: 3, biology: 5 });
    expect(weights.physics).toBeGreaterThan(weights.chemistry);
    expect(weights.chemistry).toBeGreaterThan(weights.biology);
  });

  it('weights sum to 1', () => {
    const weights = subjectPlanWeights({ physics: 2, chemistry: 4, biology: 3 });
    const total = weights.physics + weights.chemistry + weights.biology;
    expect(total).toBeCloseTo(1, 10);
  });

  it('weights equal-confidence subjects equally', () => {
    const weights = subjectPlanWeights({ physics: 3, chemistry: 3, biology: 3 });
    expect(weights.physics).toBeCloseTo(1 / 3, 10);
    expect(weights.chemistry).toBeCloseTo(1 / 3, 10);
    expect(weights.biology).toBeCloseTo(1 / 3, 10);
  });
});
