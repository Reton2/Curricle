import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import {
  sessionsGet,
  sessionsIdDelete,
  sessionsIdPatch,
  sessionsPost,
} from '@reton2/curricle-api/functions';
import { map, Observable } from 'rxjs';
import { SessionRequest, StudySession } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class SessionApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  list(courseId?: string): Observable<StudySession[]> {
    return sessionsGet(this.http, this.config.rootUrl, courseId ? { courseId } : undefined).pipe(
      map((r) => r.body.sessions)
    );
  }

  create(req: SessionRequest): Observable<StudySession> {
    return sessionsPost(this.http, this.config.rootUrl, { body: req }).pipe(
      map((r) => r.body.saved)
    );
  }

  update(id: number, req: SessionRequest): Observable<StudySession> {
    return sessionsIdPatch(this.http, this.config.rootUrl, { id, body: req }).pipe(
      map((r) => r.body.saved)
    );
  }

  delete(id: number): Observable<StudySession> {
    return sessionsIdDelete(this.http, this.config.rootUrl, { id }).pipe(
      map((r) => r.body.deleted)
    );
  }
}
