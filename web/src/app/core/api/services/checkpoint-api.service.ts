import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import {
  checkpointsGet,
  checkpointsIdDelete,
  checkpointsPost,
} from '@reton2/curricle-api/functions';
import { map, Observable } from 'rxjs';
import { CheckpointLog, CreateCheckpointRequest } from '../models/tracking.model';

@Injectable({ providedIn: 'root' })
export class CheckpointApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  list(opts?: { courseId?: string; objectiveId?: string }): Observable<CheckpointLog[]> {
    return checkpointsGet(this.http, this.config.rootUrl, opts).pipe(map((r) => r.body.logs));
  }

  create(req: CreateCheckpointRequest): Observable<CheckpointLog> {
    return checkpointsPost(this.http, this.config.rootUrl, { body: req }).pipe(
      map((r) => r.body.saved)
    );
  }

  delete(id: number): Observable<CheckpointLog> {
    return checkpointsIdDelete(this.http, this.config.rootUrl, { id }).pipe(
      map((r) => r.body.deleted)
    );
  }
}
