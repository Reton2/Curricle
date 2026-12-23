import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { CheckpointLog, CreateCheckpointRequest } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class CheckpointApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/checkpoints';

  list(opts?: { courseId?: string; objectiveId?: string }): Observable<CheckpointLog[]> {
    let params = new HttpParams();
    if (opts?.courseId) params = params.set('courseId', opts.courseId);
    if (opts?.objectiveId) params = params.set('objectiveId', opts.objectiveId);
    return this.http
      .get<{ logs: CheckpointLog[] }>(this.base, { params })
      .pipe(map((r) => r.logs));
  }

  create(req: CreateCheckpointRequest): Observable<CheckpointLog> {
    return this.http.post<{ saved: CheckpointLog }>(this.base, req).pipe(map((r) => r.saved));
  }

  delete(id: number): Observable<CheckpointLog> {
    return this.http
      .delete<{ deleted: CheckpointLog }>(`${this.base}/${id}`)
      .pipe(map((r) => r.deleted));
  }
}
