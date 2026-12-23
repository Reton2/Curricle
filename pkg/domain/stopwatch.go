package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// StopwatchRepository persists active lesson timers and atomically converts
// stopped timers into study sessions.
type StopwatchRepository interface {
	ListTimers(ctx context.Context, programID, courseID string) ([]idos.ActiveTimerIDO, error)
	StartTimer(ctx context.Context, t idos.ActiveTimerIDO) (idos.ActiveTimerIDO, error)
	StopTimerAndCreateSession(
		ctx context.Context,
		programID, lessonID string,
		buildSession func(timer idos.ActiveTimerIDO) idos.StudySessionIDO,
	) (idos.StudySessionIDO, error)
}

// StopwatchService manages per-lesson stopwatches.
type StopwatchService interface {
	List(ctx context.Context, courseID string) ([]dtos.ActiveTimer, error)
	Start(ctx context.Context, req dtos.StartTimerRequest) (dtos.ActiveTimer, error)
	Stop(ctx context.Context, req dtos.StopTimerRequest) (dtos.StopTimerResult, error)
}
