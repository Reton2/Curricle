import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { Program } from '../../core/api/models/curriculum.model';
import { CourseStats, ProgramStats } from '../../core/api/models/stats.model';
import { StudySession } from '../../core/api/models/tracking.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { DashboardStore } from './dashboard.store';

function makeCourseStats(overrides: Partial<CourseStats> = {}): CourseStats {
  return {
    courseId: 'M1',
    slug: 'm1',
    title: 'Algebra',
    track: 'math',
    plan: 'core',
    level: 'intro',
    tier: 1,
    durationWeeks: 6,
    prerequisites: [],
    totalLessons: 4,
    doneLessons: 0,
    inProgress: 0,
    needsReview: 0,
    completionPct: 0,
    loggedMinutes: 0,
    estimatedHours: 20,
    prereqsMet: true,
    prereqState: 'none',
    missingPrereqs: [],
    ...overrides,
  };
}

const MOCK_PROGRAM: Program = {
  id: 'p1',
  title: 'Program',
  description: '',
  version: '1',
  updated: '2026-12-23',
  weeklyHourTarget: 10,
  taxonomies: {
    tracks: { math: { label: 'Math' } },
    plans: { core: { label: 'Core' }, elective: { label: 'Elective' } },
    levels: { intro: { label: 'Intro' } },
    resourceKinds: {},
    exerciseTypes: {},
  },
  pacingProfiles: {},
  dependencyOrder: [],
};

describe('DashboardStore', () => {
  it('loads stats, filters by status/plan, and refreshes on session creation', () => {
    const courses = [
      makeCourseStats({ courseId: 'M1', plan: 'core', doneLessons: 4, totalLessons: 4 }),
      makeCourseStats({ courseId: 'M2', plan: 'core', inProgress: 1 }),
      makeCourseStats({ courseId: 'M3', plan: 'elective', needsReview: 1 }),
    ];
    const stats: ProgramStats = {
      programId: 'p1',
      programTitle: 'Program',
      totalCourses: 3,
      doneCourses: 1,
      totalLessons: 12,
      doneLessons: 5,
      reviewCount: 1,
      totalHours: 60,
      completionPct: 42,
      totalMinutes: 120,
      activeTimers: 0,
      courses,
    };

    const getStats = vi.fn(() => of(stats));
    const created$ = new Subject<StudySession>();

    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        { provide: CurriculumApiService, useValue: { getProgram: () => of(MOCK_PROGRAM) } },
        { provide: StatsApiService, useValue: { get: getStats } },
        {
          provide: SessionEventsService,
          useValue: { sessionCreated$: created$.asObservable() },
        },
      ],
    });

    const store = TestBed.inject(DashboardStore);
    store.load();

    expect(store.loading()).toBe(false);
    expect(store.completedCount()).toBe(1);
    expect(store.ongoingCount()).toBe(2);
    expect(store.reviewCourseCount()).toBe(1);
    expect(store.filteredCourses().map((c) => c.courseId)).toEqual(['M2', 'M3']);

    store.filter.set('completed');
    expect(store.filteredCourses().map((c) => c.courseId)).toEqual(['M1']);

    store.filter.set('elective');
    expect(store.filteredCourses().map((c) => c.courseId)).toEqual(['M3']);

    created$.next({
      id: 1,
      programId: 'p1',
      courseId: 'M2',
      lessonId: 'L1',
      minutes: 30,
      sessionDate: '2026-12-23',
      createdAt: '2026-12-23T00:00:00Z',
    });
    expect(getStats).toHaveBeenCalledTimes(2);
  });
});
