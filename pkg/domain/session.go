package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// SessionRepository persists study session records.
type SessionRepository interface {
	ListSessions(ctx context.Context, programID, courseID string) ([]idos.StudySessionIDO, error)
	CreateSession(ctx context.Context, s idos.StudySessionIDO) (idos.StudySessionIDO, error)
	UpdateSession(ctx context.Context, s idos.StudySessionIDO) (idos.StudySessionIDO, error)
	DeleteSession(ctx context.Context, programID string, id int64) (idos.StudySessionIDO, error)
}

// SessionService manages study session logging and CRUD.
type SessionService interface {
	List(ctx context.Context, courseID string) ([]dtos.StudySession, error)
	Create(ctx context.Context, req dtos.SessionRequest) (dtos.StudySession, error)
	Update(ctx context.Context, id int64, req dtos.SessionRequest) (dtos.StudySession, error)
	Delete(ctx context.Context, id int64) (dtos.StudySession, error)
}
