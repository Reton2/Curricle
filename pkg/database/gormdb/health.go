package gormdb

import (
	"context"

	"github.com/Reton2/Curricle/pkg/domain"
)

// HealthRepository implements domain.HealthRepository on top of *DB.
type HealthRepository struct {
	db *DB
}

// NewHealthRepository constructs a domain.HealthRepository.
func NewHealthRepository(db *DB) domain.HealthRepository {
	return &HealthRepository{db: db}
}

func (r *HealthRepository) Ping(ctx context.Context) error {
	sqlDB, err := r.db.gorm.DB()
	if err != nil {
		return err
	}
	return sqlDB.PingContext(ctx)
}
