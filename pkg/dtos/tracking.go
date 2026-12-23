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
	Status    string `json:"status"`
	ProgramID string `json:"programId"`
	Courses   int    `json:"courses"`
}

// ObjectiveProgress is the outgoing DTO for lesson/objective progress.
type ObjectiveProgress struct {
	ProgramID   string          `json:"programId"`
	ObjectiveID string          `json:"objectiveId"`
	CourseID    string          `json:"courseId"`
	Status      ObjectiveStatus `json:"status"`
	Confidence  *int            `json:"confidence"`
	CompletedAt *time.Time      `json:"completedAt"`
	UpdatedAt   time.Time       `json:"updatedAt"`
}

// UpsertProgressRequest is the incoming DTO for updating objective progress.
// CourseID is derived server-side from ObjectiveID.
type UpsertProgressRequest struct {
	ObjectiveID string          `json:"objectiveId"`
	Status      ObjectiveStatus `json:"status"`
	Confidence  *int            `json:"confidence"`
}

// StudySession is the outgoing DTO for a logged study session.
type StudySession struct {
	ID          int64     `json:"id"`
	ProgramID   string    `json:"programId"`
	CourseID    string    `json:"courseId"`
	LessonID    string    `json:"lessonId"`
	Minutes     int       `json:"minutes"`
	SessionDate string    `json:"sessionDate"`
	Notes       *string   `json:"notes"`
	CreatedAt   time.Time `json:"createdAt"`
}

// SessionRequest is the incoming DTO for creating or updating a study session.
// CourseID is derived server-side from LessonID.
type SessionRequest struct {
	LessonID    string  `json:"lessonId"`
	Minutes     int     `json:"minutes"`
	SessionDate string  `json:"sessionDate"`
	Notes       *string `json:"notes"`
}

// ActiveTimer is the outgoing DTO for an active lesson stopwatch.
type ActiveTimer struct {
	ProgramID string    `json:"programId"`
	LessonID  string    `json:"lessonId"`
	CourseID  string    `json:"courseId"`
	StartedAt time.Time `json:"startedAt"`
}

// StartTimerRequest is the incoming DTO for starting a lesson stopwatch.
// CourseID is derived server-side from LessonID.
type StartTimerRequest struct {
	LessonID string `json:"lessonId"`
}

// StopTimerRequest is the incoming DTO for stopping a lesson stopwatch.
type StopTimerRequest struct {
	LessonID    string `json:"lessonId"`
	SessionDate string `json:"sessionDate,omitempty"`
}

// StopTimerResult is the outgoing DTO when stopping a timer and logging its session.
type StopTimerResult struct {
	Saved          StudySession `json:"saved"`
	ElapsedMinutes int          `json:"elapsedMinutes"`
}

// CheckpointLog is the outgoing DTO for a checkpoint reflection log.
type CheckpointLog struct {
	ID          int64     `json:"id"`
	ProgramID   string    `json:"programId"`
	ObjectiveID string    `json:"objectiveId"`
	Passed      bool      `json:"passed"`
	Reflection  *string   `json:"reflection"`
	LoggedAt    time.Time `json:"loggedAt"`
}

// CreateCheckpointRequest is the incoming DTO for recording a checkpoint attempt.
type CreateCheckpointRequest struct {
	ObjectiveID string  `json:"objectiveId"`
	Passed      bool    `json:"passed"`
	Reflection  *string `json:"reflection"`
}
