package domain

import (
	"context"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// HealthRepository checks persistence layer connectivity.
type HealthRepository interface {
	Ping(ctx context.Context) error
}

// HealthService reports application readiness across curriculum and persistence.
type HealthService interface {
	Check(ctx context.Context) (dtos.HealthStatus, error)
}
