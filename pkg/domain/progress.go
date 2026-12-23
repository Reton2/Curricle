package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// ProgressRepository persists per-objective mastery status and confidence.
type ProgressRepository interface {
	ListProgress(ctx context.Context, programID, courseID string) ([]idos.ObjectiveProgressIDO, error)
	UpsertProgress(ctx context.Context, p idos.ObjectiveProgressIDO) (idos.ObjectiveProgressIDO, error)
}

// ProgressService manages lesson/objective mastery progress.
type ProgressService interface {
	List(ctx context.Context, courseID string) ([]dtos.ObjectiveProgress, error)
	Upsert(ctx context.Context, req dtos.UpsertProgressRequest) (dtos.ObjectiveProgress, error)
}
