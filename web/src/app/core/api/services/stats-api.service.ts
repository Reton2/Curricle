import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import { statsGet } from '@reton2/curricle-api/functions';
import { map, Observable } from 'rxjs';
import { ProgramStats } from '../models/stats.model';

@Injectable({ providedIn: 'root' })
export class StatsApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  get(): Observable<ProgramStats> {
    return statsGet(this.http, this.config.rootUrl).pipe(map((r) => r.body.stats));
  }
}
