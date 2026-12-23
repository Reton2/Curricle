package dtos

// ErrorResponse is the standard error JSON envelope returned by the REST API.
type ErrorResponse struct {
	Error string `json:"error"`
}

// AuthStatusResponse reports whether authentication is enabled and active.
type AuthStatusResponse struct {
	Enabled       bool `json:"enabled"`
	Authenticated bool `json:"authenticated"`
}

type ProgramResponse struct {
	Program Program `json:"program"`
}

type CoursesResponse struct {
	Courses []Course `json:"courses"`
}

type CourseResponse struct {
	Course Course `json:"course"`
}

type ResourcesResponse struct {
	Resources []IndexedResource `json:"resources"`
}

type ProgressListResponse struct {
	Progress []ObjectiveProgress `json:"progress"`
}

type ProgressSavedResponse struct {
	Saved ObjectiveProgress `json:"saved"`
}

type SessionsListResponse struct {
	Sessions []StudySession `json:"sessions"`
}

type SessionSavedResponse struct {
	Saved StudySession `json:"saved"`
}

type SessionDeletedResponse struct {
	Deleted StudySession `json:"deleted"`
}

type TimersListResponse struct {
	Timers []ActiveTimer `json:"timers"`
}

type TimerStartedResponse struct {
	Timer ActiveTimer `json:"timer"`
}

type CheckpointsListResponse struct {
	Logs []CheckpointLog `json:"logs"`
}

type CheckpointSavedResponse struct {
	Saved CheckpointLog `json:"saved"`
}

type CheckpointDeletedResponse struct {
	Deleted CheckpointLog `json:"deleted"`
}

type StatsResponse struct {
	Stats ProgramStats `json:"stats"`
}
