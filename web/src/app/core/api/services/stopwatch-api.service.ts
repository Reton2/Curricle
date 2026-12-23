import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ActiveTimer, StartTimerRequest, StopTimerResult } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class StopwatchApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/timers';

  list(courseId?: string): Observable<ActiveTimer[]> {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http
      .get<{ timers: ActiveTimer[] }>(this.base, { params })
      .pipe(map((r) => r.timers));
  }

  start(req: StartTimerRequest): Observable<ActiveTimer> {
    return this.http.post<{ timer: ActiveTimer }>(this.base, req).pipe(map((r) => r.timer));
  }

  stop(lessonId: string, sessionDate?: string): Observable<StopTimerResult> {
    let params = new HttpParams();
    if (sessionDate) params = params.set('sessionDate', sessionDate);
    return this.http.delete<StopTimerResult>(
      `${this.base}/${encodeURIComponent(lessonId)}`,
      { params }
    );
  }
}
