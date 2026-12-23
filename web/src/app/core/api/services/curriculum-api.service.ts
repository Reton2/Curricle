import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, shareReplay, throwError } from 'rxjs';
import { Course, IndexedResource, Program } from '../models/curriculum.model';

@Injectable({ providedIn: 'root' })
export class CurriculumApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';
  private readonly cache = new Map<string, Observable<unknown>>();

  getProgram(): Observable<Program> {
    return this.cachedGet(
      'program',
      `${this.base}/program`,
      (r: { program: Program }) => r.program
    );
  }

  listCourses(): Observable<Course[]> {
    return this.cachedGet(
      'courses',
      `${this.base}/courses`,
      (r: { courses: Course[] }) => r.courses
    );
  }

  getCourseBySlug(slug: string): Observable<Course> {
    return this.http
      .get<{ course: Course }>(`${this.base}/courses/${encodeURIComponent(slug)}`)
      .pipe(map((r) => r.course));
  }

  listResources(): Observable<IndexedResource[]> {
    return this.cachedGet(
      'resources',
      `${this.base}/resources`,
      (r: { resources: IndexedResource[] }) => r.resources
    );
  }

  private cachedGet<TRaw, TOut>(
    key: string,
    url: string,
    select: (raw: TRaw) => TOut
  ): Observable<TOut> {
    const existing = this.cache.get(key) as Observable<TOut> | undefined;
    if (existing) {
      return existing;
    }

    const request$ = this.http.get<TRaw>(url).pipe(
      map(select),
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
