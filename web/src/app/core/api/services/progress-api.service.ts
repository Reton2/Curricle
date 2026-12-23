import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import { progressGet, progressPut } from '@reton2/curricle-api/functions';
import { map, Observable } from 'rxjs';
import { ObjectiveProgress, UpsertProgressRequest } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class ProgressApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  list(courseId?: string): Observable<ObjectiveProgress[]> {
    return progressGet(this.http, this.config.rootUrl, courseId ? { courseId } : undefined).pipe(
      map((r) => r.body.progress)
    );
  }

  upsert(req: UpsertProgressRequest): Observable<ObjectiveProgress> {
    return progressPut(this.http, this.config.rootUrl, { body: req }).pipe(
      map((r) => r.body.saved)
    );
  }
}
