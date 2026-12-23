import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { StudySession } from '../../core/api/models/tracking.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { SessionsStore } from './sessions.store';

function makeSession(id: number, sessionDate: string): StudySession {
  return {
    id,
    programId: 'p1',
    courseId: 'M1',
    lessonId: 'L1',
    minutes: 30,
    sessionDate,
    createdAt: `${sessionDate}T10:00:00Z`,
  };
}

describe('SessionsStore', () => {
  it('sorts sessions descending and deduplicates prepended sessions', () => {
    const events = new SessionEventsService();

    TestBed.configureTestingModule({
      providers: [
        SessionsStore,
        {
          provide: CurriculumApiService,
          useValue: {
            getProgram: () => of({ weeklyHourTarget: 8 }),
            listCourses: () => of([]),
          },
        },
        {
          provide: SessionApiService,
          useValue: {
            list: () => of([makeSession(1, '2026-12-20'), makeSession(2, '2026-12-22')]),
          },
        },
        { provide: SessionEventsService, useValue: events },
      ],
    });

    const store = TestBed.inject(SessionsStore);
    store.load();
    expect(store.sessions().map((s) => s.id)).toEqual([2, 1]);

    events.emitCreated(makeSession(2, '2026-12-22'));
    expect(store.sessions().map((s) => s.id)).toEqual([2, 1]);

    events.emitCreated(makeSession(3, '2026-12-23'));
    expect(store.sessions().map((s) => s.id)).toEqual([3, 2, 1]);
  });
});
