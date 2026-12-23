export type ObjectiveStatus = 'todo' | 'in_progress' | 'done' | 'review';

export interface AuthStatus {
  enabled: boolean;
  authenticated: boolean;
}

export interface ObjectiveProgress {
  programId: string;
  objectiveId: string;
  courseId: string;
  status: ObjectiveStatus;
  confidence: number | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface UpsertProgressRequest {
  objectiveId: string;
  status: ObjectiveStatus;
  confidence?: number | null;
}

export interface StudySession {
  id: number;
  programId: string;
  courseId: string;
  lessonId: string;
  minutes: number;
  sessionDate: string;
  notes: string | null;
  createdAt: string;
}

export interface SessionRequest {
  lessonId: string;
  minutes: number;
  sessionDate: string;
  notes?: string | null;
}

export interface ActiveTimer {
  programId: string;
  lessonId: string;
  courseId: string;
  startedAt: string;
}

export interface StartTimerRequest {
  lessonId: string;
}

export interface StopTimerResult {
  saved: StudySession;
  elapsedMinutes: number;
}

export interface CheckpointLog {
  id: number;
  programId: string;
  objectiveId: string;
  passed: boolean;
  reflection: string | null;
  loggedAt: string;
}

export interface CreateCheckpointRequest {
  objectiveId: string;
  passed: boolean;
  reflection?: string | null;
}
