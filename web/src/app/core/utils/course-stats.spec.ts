import { describe, expect, it } from 'vitest';
import { CourseStats } from '../api/models/stats.model';
import { isCourseCompleted, isCourseOngoing } from './course-stats';

function makeCourse(overrides: Partial<CourseStats> = {}): CourseStats {
  return {
    courseId: 'MATH101',
    slug: 'math-101',
    title: 'Calculus I',
    track: 'math',
    plan: 'core',
    level: 'intro',
    tier: 1,
    durationWeeks: 8,
    prerequisites: [],
    totalLessons: 10,
    doneLessons: 0,
    inProgress: 0,
    needsReview: 0,
    completionPct: 0,
    loggedMinutes: 0,
    estimatedHours: 40,
    prereqsMet: true,
    prereqState: 'none',
    missingPrereqs: [],
    ...overrides,
  };
}

describe('course-stats utils', () => {
  it('marks a course completed only when it has lessons and all are done', () => {
    expect(isCourseCompleted(makeCourse({ totalLessons: 0, doneLessons: 0 }))).toBe(false);
    expect(isCourseCompleted(makeCourse({ totalLessons: 10, doneLessons: 9 }))).toBe(false);
    expect(isCourseCompleted(makeCourse({ totalLessons: 10, doneLessons: 10 }))).toBe(true);
  });

  it('marks an incomplete course ongoing if any lesson is started, done, or needs review', () => {
    expect(isCourseOngoing(makeCourse())).toBe(false);
    expect(isCourseOngoing(makeCourse({ inProgress: 1 }))).toBe(true);
    expect(isCourseOngoing(makeCourse({ doneLessons: 2 }))).toBe(true);
    expect(isCourseOngoing(makeCourse({ needsReview: 1 }))).toBe(true);
    expect(isCourseOngoing(makeCourse({ totalLessons: 10, doneLessons: 10 }))).toBe(false);
  });
});
