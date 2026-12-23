package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// StatsService computes aggregated program and per-course completion statistics.
type StatsService interface {
	Get(ctx context.Context) (dtos.ProgramStats, error)
}
