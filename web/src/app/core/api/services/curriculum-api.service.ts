import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import {
  coursesGet,
  coursesSlugGet,
  programGet,
  resourcesGet,
} from '@reton2/curricle-api/functions';
import { catchError, map, Observable, shareReplay, throwError } from 'rxjs';
import { Course, IndexedResource, Program } from '../models/curriculum.model';

@Injectable({ providedIn: 'root' })
export class CurriculumApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);
  private readonly cache = new Map<string, Observable<unknown>>();

  getProgram(): Observable<Program> {
    return this.cachedGet('program', () =>
      programGet(this.http, this.config.rootUrl).pipe(map((r) => r.body.program))
    );
  }

  listCourses(): Observable<Course[]> {
    return this.cachedGet('courses', () =>
      coursesGet(this.http, this.config.rootUrl).pipe(map((r) => r.body.courses))
    );
  }

  getCourseBySlug(slug: string): Observable<Course> {
    return coursesSlugGet(this.http, this.config.rootUrl, { slug }).pipe(map((r) => r.body.course));
  }

  listResources(): Observable<IndexedResource[]> {
    return this.cachedGet('resources', () =>
      resourcesGet(this.http, this.config.rootUrl).pipe(map((r) => r.body.resources))
    );
  }

  private cachedGet<TOut>(key: string, createRequest: () => Observable<TOut>): Observable<TOut> {
    const existing = this.cache.get(key) as Observable<TOut> | undefined;
    if (existing) {
      return existing;
    }

    const request$ = createRequest().pipe(
      catchError((err: unknown) => {
        this.cache.delete(key);
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    this.cache.set(key, request$);
    return request$;
  }
}
