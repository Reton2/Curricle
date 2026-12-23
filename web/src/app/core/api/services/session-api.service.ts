import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { SessionRequest, StudySession } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class SessionApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/sessions';

  list(courseId?: string): Observable<StudySession[]> {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http
      .get<{ sessions: StudySession[] }>(this.base, { params })
      .pipe(map((r) => r.sessions));
  }

  create(req: SessionRequest): Observable<StudySession> {
    return this.http.post<{ saved: StudySession }>(this.base, req).pipe(map((r) => r.saved));
  }

  update(id: number, req: SessionRequest): Observable<StudySession> {
    return this.http
      .patch<{ saved: StudySession }>(`${this.base}/${id}`, req)
      .pipe(map((r) => r.saved));
  }

  delete(id: number): Observable<StudySession> {
    return this.http
      .delete<{ deleted: StudySession }>(`${this.base}/${id}`)
      .pipe(map((r) => r.deleted));
  }
}
