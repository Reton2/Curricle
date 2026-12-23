package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// CheckpointRepository persists lesson checkpoint attempt/reflection logs.
type CheckpointRepository interface {
	ListCheckpoints(ctx context.Context, programID, objectiveID string) ([]idos.CheckpointLogIDO, error)
	CreateCheckpoint(ctx context.Context, c idos.CheckpointLogIDO) (idos.CheckpointLogIDO, error)
	DeleteCheckpoint(ctx context.Context, programID string, id int64) (idos.CheckpointLogIDO, error)
}

// CheckpointService manages lesson checkpoint attempt logs.
type CheckpointService interface {
	List(ctx context.Context, courseID, objectiveID string) ([]dtos.CheckpointLog, error)
	Create(ctx context.Context, req dtos.CreateCheckpointRequest) (dtos.CheckpointLog, error)
	Delete(ctx context.Context, id int64) (dtos.CheckpointLog, error)
}
