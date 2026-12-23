import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApiConfiguration } from '@reton2/curricle-api/api-configuration';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Program } from '../models/curriculum.model';
import { CurriculumApiService } from './curriculum-api.service';

const MOCK_PROGRAM: Program = {
  id: 'prog-1',
  title: 'Math Curriculum',
  description: 'Self study',
  version: '1.0',
  updated: '2026-12-23',
  weeklyHourTarget: 10,
  taxonomies: {
    tracks: {},
    plans: {},
    levels: {},
    resourceKinds: {},
    exerciseTypes: {},
  },
  pacingProfiles: {},
  dependencyOrder: [],
};

describe('CurriculumApiService', () => {
  let service: CurriculumApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiConfiguration('/api/v1'),
      ],
    });
    service = TestBed.inject(CurriculumApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('caches successful getProgram responses', () => {
    let first: Program | undefined;
    let second: Program | undefined;

    service.getProgram().subscribe((p) => (first = p));
    const req = http.expectOne('/api/v1/program');
    req.flush({ program: MOCK_PROGRAM });

    service.getProgram().subscribe((p) => (second = p));
    http.expectNone('/api/v1/program');

    expect(first).toEqual(MOCK_PROGRAM);
    expect(second).toEqual(MOCK_PROGRAM);
  });

  it('evicts the cache entry when a request fails so subsequent calls retry', () => {
    let errored = false;
    service.getProgram().subscribe({
      error: () => (errored = true),
    });

    http
      .expectOne('/api/v1/program')
      .flush('Server error', { status: 503, statusText: 'Service Unavailable' });
    expect(errored).toBe(true);

    let recovered: Program | undefined;
    service.getProgram().subscribe((p) => (recovered = p));
    http.expectOne('/api/v1/program').flush({ program: MOCK_PROGRAM });
    expect(recovered).toEqual(MOCK_PROGRAM);
  });
});
