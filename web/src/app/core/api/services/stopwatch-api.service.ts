import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import { timersGet, timersLessonIdDelete, timersPost } from '@reton2/curricle-api/functions';
import { map, Observable } from 'rxjs';
import { ActiveTimer, StartTimerRequest, StopTimerResult } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class StopwatchApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  list(courseId?: string): Observable<ActiveTimer[]> {
    return timersGet(this.http, this.config.rootUrl, courseId ? { courseId } : undefined).pipe(
      map((r) => r.body.timers)
    );
  }

  start(req: StartTimerRequest): Observable<ActiveTimer> {
    return timersPost(this.http, this.config.rootUrl, { body: req }).pipe(map((r) => r.body.timer));
  }

  stop(lessonId: string, sessionDate?: string): Observable<StopTimerResult> {
    return timersLessonIdDelete(this.http, this.config.rootUrl, {
      lessonId,
      sessionDate,
    }).pipe(map((r) => r.body));
  }
}
