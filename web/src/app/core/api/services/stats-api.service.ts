import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ProgramStats } from '../models/stats.model';

@Injectable({ providedIn: 'root' })
export class StatsApiService {
  private readonly http = inject(HttpClient);

  get(): Observable<ProgramStats> {
    return this.http.get<{ stats: ProgramStats }>('/api/v1/stats').pipe(map((r) => r.stats));
  }
}
