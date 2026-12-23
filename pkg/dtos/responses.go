package dtos

// ErrorResponse is the standard error JSON envelope returned by the REST API.
type ErrorResponse struct {
	Error string `json:"error" validate:"required"`
}

// AuthStatusResponse reports whether authentication is enabled and active.
type AuthStatusResponse struct {
	Enabled       bool `json:"enabled" validate:"required"`
	Authenticated bool `json:"authenticated" validate:"required"`
}

type ProgramResponse struct {
	Program Program `json:"program" validate:"required"`
}

type CoursesResponse struct {
	Courses []Course `json:"courses" validate:"required"`
}

type CourseResponse struct {
	Course Course `json:"course" validate:"required"`
}

type ResourcesResponse struct {
	Resources []IndexedResource `json:"resources" validate:"required"`
}

type ProgressListResponse struct {
	Progress []ObjectiveProgress `json:"progress" validate:"required"`
}

type ProgressSavedResponse struct {
	Saved ObjectiveProgress `json:"saved" validate:"required"`
}

type SessionsListResponse struct {
	Sessions []StudySession `json:"sessions" validate:"required"`
}

type SessionSavedResponse struct {
	Saved StudySession `json:"saved" validate:"required"`
}

type SessionDeletedResponse struct {
	Deleted StudySession `json:"deleted" validate:"required"`
}

type TimersListResponse struct {
	Timers []ActiveTimer `json:"timers" validate:"required"`
}

type TimerStartedResponse struct {
	Timer ActiveTimer `json:"timer" validate:"required"`
}

type CheckpointsListResponse struct {
	Logs []CheckpointLog `json:"logs" validate:"required"`
}

type CheckpointSavedResponse struct {
	Saved CheckpointLog `json:"saved" validate:"required"`
}

type CheckpointDeletedResponse struct {
	Deleted CheckpointLog `json:"deleted" validate:"required"`
}

type StatsResponse struct {
	Stats ProgramStats `json:"stats" validate:"required"`
}
