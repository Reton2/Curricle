package gormdb

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

// CheckpointRepository implements domain.CheckpointRepository for the checkpoint_logs table.
type CheckpointRepository struct {
	db *DB
}

// NewCheckpointRepository constructs a domain.CheckpointRepository.
func NewCheckpointRepository(db *DB) domain.CheckpointRepository {
	return &CheckpointRepository{db: db}
}

func (r *CheckpointRepository) ListCheckpoints(ctx context.Context, programID, objectiveID string) ([]idos.CheckpointLogIDO, error) {
	var rows []idos.CheckpointLogIDO
	q := r.db.gorm.WithContext(ctx).Where("program_id = ?", programID)
	if objectiveID != "" {
		q = q.Where("objective_id = ?", objectiveID)
	}
	if err := q.Order("logged_at DESC, id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *CheckpointRepository) CreateCheckpoint(ctx context.Context, c idos.CheckpointLogIDO) (idos.CheckpointLogIDO, error) {
	if err := r.db.gorm.WithContext(ctx).Create(&c).Error; err != nil {
		return idos.CheckpointLogIDO{}, err
	}
	return c, nil
}

func (r *CheckpointRepository) DeleteCheckpoint(ctx context.Context, programID string, id int64) (idos.CheckpointLogIDO, error) {
	var existing idos.CheckpointLogIDO
	err := r.db.gorm.WithContext(ctx).
		Where("id = ? AND program_id = ?", id, programID).
		First(&existing).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return idos.CheckpointLogIDO{}, domain.ErrNotFound
	}
	if err != nil {
		return idos.CheckpointLogIDO{}, err
	}
	if err := r.db.gorm.WithContext(ctx).Delete(&existing).Error; err != nil {
		return idos.CheckpointLogIDO{}, err
	}
	return existing, nil
}
