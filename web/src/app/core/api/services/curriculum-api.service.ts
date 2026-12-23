import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { Course, IndexedResource, Program } from '../models/curriculum.model';

@Injectable({ providedIn: 'root' })
export class CurriculumApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  getProgram(): Observable<Program> {
    return this.http.get<{ program: Program }>(`${this.base}/program`).pipe(map((r) => r.program));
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
    return this.http
      .get<{ resources: IndexedResource[] }>(`${this.base}/resources`)
      .pipe(map((r) => r.resources));
  }
}
