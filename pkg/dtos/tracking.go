package dtos

import "time"

// ObjectiveStatus represents the mastery status of a lesson/objective.
type ObjectiveStatus string

const (
	StatusTodo       ObjectiveStatus = "todo"
	StatusInProgress ObjectiveStatus = "in_progress"
	StatusDone       ObjectiveStatus = "done"
	StatusReview     ObjectiveStatus = "review"
)

// Valid reports whether s is a supported ObjectiveStatus.
func (s ObjectiveStatus) Valid() bool {
	switch s {
	case StatusTodo, StatusInProgress, StatusDone, StatusReview:
		return true
	default:
		return false
	}
}

// HealthStatus summarizes system readiness.
type HealthStatus struct {
	Status    string `json:"status" validate:"required"`
	ProgramID string `json:"programId" validate:"required"`
	Courses   int    `json:"courses" validate:"required"`
}

// ObjectiveProgress is the outgoing DTO for lesson/objective progress.
type ObjectiveProgress struct {
	ProgramID   string          `json:"programId" validate:"required"`
	ObjectiveID string          `json:"objectiveId" validate:"required"`
	CourseID    string          `json:"courseId" validate:"required"`
	Status      ObjectiveStatus `json:"status" validate:"required"`
	Confidence  *int            `json:"confidence,omitempty"`
	CompletedAt *time.Time      `json:"completedAt,omitempty"`
	UpdatedAt   time.Time       `json:"updatedAt" validate:"required"`
}

// UpsertProgressRequest is the incoming DTO for updating objective progress.
// CourseID is derived server-side from ObjectiveID.
type UpsertProgressRequest struct {
	ObjectiveID string          `json:"objectiveId" validate:"required"`
	Status      ObjectiveStatus `json:"status" validate:"required"`
	Confidence  *int            `json:"confidence,omitempty"`
}

// StudySession is the outgoing DTO for a logged study session.
type StudySession struct {
	ID          int64     `json:"id" validate:"required"`
	ProgramID   string    `json:"programId" validate:"required"`
	CourseID    string    `json:"courseId" validate:"required"`
	LessonID    string    `json:"lessonId" validate:"required"`
	Minutes     int       `json:"minutes" validate:"required"`
	SessionDate string    `json:"sessionDate" validate:"required"`
	Notes       *string   `json:"notes,omitempty"`
	CreatedAt   time.Time `json:"createdAt" validate:"required"`
}

// SessionRequest is the incoming DTO for creating or updating a study session.
// CourseID is derived server-side from LessonID.
type SessionRequest struct {
	LessonID    string  `json:"lessonId" validate:"required"`
	Minutes     int     `json:"minutes" validate:"required"`
	SessionDate string  `json:"sessionDate" validate:"required"`
	Notes       *string `json:"notes,omitempty"`
}

// ActiveTimer is the outgoing DTO for an active lesson stopwatch.
type ActiveTimer struct {
	ProgramID string    `json:"programId" validate:"required"`
	LessonID  string    `json:"lessonId" validate:"required"`
	CourseID  string    `json:"courseId" validate:"required"`
	StartedAt time.Time `json:"startedAt" validate:"required"`
}

// StartTimerRequest is the incoming DTO for starting a lesson stopwatch.
// CourseID is derived server-side from LessonID.
type StartTimerRequest struct {
	LessonID string `json:"lessonId" validate:"required"`
}

// StopTimerRequest is the incoming DTO for stopping a lesson stopwatch.
type StopTimerRequest struct {
	LessonID    string `json:"lessonId" validate:"required"`
	SessionDate string `json:"sessionDate,omitempty"`
}

// StopTimerResult is the outgoing DTO when stopping a timer and logging its session.
type StopTimerResult struct {
	Saved          StudySession `json:"saved" validate:"required"`
	ElapsedMinutes int          `json:"elapsedMinutes" validate:"required"`
}

// CheckpointLog is the outgoing DTO for a checkpoint reflection log.
type CheckpointLog struct {
	ID          int64     `json:"id" validate:"required"`
	ProgramID   string    `json:"programId" validate:"required"`
	ObjectiveID string    `json:"objectiveId" validate:"required"`
	Passed      bool      `json:"passed" validate:"required"`
	Reflection  *string   `json:"reflection,omitempty"`
	LoggedAt    time.Time `json:"loggedAt" validate:"required"`
}

// CreateCheckpointRequest is the incoming DTO for recording a checkpoint attempt.
type CreateCheckpointRequest struct {
	ObjectiveID string  `json:"objectiveId" validate:"required"`
	Passed      bool    `json:"passed" validate:"required"`
	Reflection  *string `json:"reflection,omitempty"`
}
