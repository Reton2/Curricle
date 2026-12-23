package gormdb

import (
	"context"

	"gorm.io/gorm/clause"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

// ProgressRepository implements domain.ProgressRepository for the objective_progress table.
type ProgressRepository struct {
	db *DB
}

// NewProgressRepository constructs a domain.ProgressRepository.
func NewProgressRepository(db *DB) domain.ProgressRepository {
	return &ProgressRepository{db: db}
}

func (r *ProgressRepository) ListProgress(ctx context.Context, programID, courseID string) ([]idos.ObjectiveProgressIDO, error) {
	var rows []idos.ObjectiveProgressIDO
	q := r.db.gorm.WithContext(ctx).Where("program_id = ?", programID)
	if courseID != "" {
		q = q.Where("course_id = ?", courseID)
	}
	if err := q.Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *ProgressRepository) UpsertProgress(ctx context.Context, p idos.ObjectiveProgressIDO) (idos.ObjectiveProgressIDO, error) {
	err := r.db.gorm.WithContext(ctx).Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "program_id"}, {Name: "objective_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"course_id", "status", "confidence", "completed_at", "updated_at",
		}),
	}).Create(&p).Error
	if err != nil {
		return idos.ObjectiveProgressIDO{}, err
	}
	return p, nil
}
