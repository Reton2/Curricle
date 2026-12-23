import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ObjectiveProgress, UpsertProgressRequest } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class ProgressApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/progress';

  list(courseId?: string): Observable<ObjectiveProgress[]> {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http
      .get<{ progress: ObjectiveProgress[] }>(this.base, { params })
      .pipe(map((r) => r.progress));
  }

  upsert(req: UpsertProgressRequest): Observable<ObjectiveProgress> {
    return this.http
      .put<{ saved: ObjectiveProgress }>(this.base, req)
      .pipe(map((r) => r.saved));
  }
}
