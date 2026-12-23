import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { StudySession } from '../api/models/tracking.model';

/**
 * Typed DI event bus for cross-feature study session updates.
 * Keeps header session logging decoupled from active page stores.
 */
@Injectable({ providedIn: 'root' })
export class SessionEventsService {
  private readonly createdSubject = new Subject<StudySession>();
  readonly sessionCreated$ = this.createdSubject.asObservable();

  emitCreated(session: StudySession): void {
    this.createdSubject.next(session);
  }
}
