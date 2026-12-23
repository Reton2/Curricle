import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, shareReplay } from 'rxjs';
import { Course, IndexedResource, Program } from '../models/curriculum.model';

@Injectable({ providedIn: 'root' })
export class CurriculumApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  private program$?: Observable<Program>;
  private resources$?: Observable<IndexedResource[]>;

  getProgram(): Observable<Program> {
    if (!this.program$) {
      this.program$ = this.http
        .get<{ program: Program }>(`${this.base}/program`)
        .pipe(
          map((r) => r.program),
          shareReplay(1)
        );
    }
    return this.program$;
  }

  listCourses(): Observable<Course[]> {
    return this.http.get<{ courses: Course[] }>(`${this.base}/courses`).pipe(map((r) => r.courses));
  }

  getCourseBySlug(slug: string): Observable<Course> {
    return this.http
      .get<{ course: Course }>(`${this.base}/courses/${encodeURIComponent(slug)}`)
      .pipe(map((r) => r.course));
  }

  listResources(): Observable<IndexedResource[]> {
    if (!this.resources$) {
      this.resources$ = this.http
        .get<{ resources: IndexedResource[] }>(`${this.base}/resources`)
        .pipe(
          map((r) => r.resources),
          shareReplay(1)
        );
    }
    return this.resources$;
  }
}
