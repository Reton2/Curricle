package gormdb

import (
	"context"
	"errors"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

// StopwatchRepository implements domain.StopwatchRepository for the active_timers table.
type StopwatchRepository struct {
	db *DB
}

// NewStopwatchRepository constructs a domain.StopwatchRepository.
func NewStopwatchRepository(db *DB) domain.StopwatchRepository {
	return &StopwatchRepository{db: db}
}

func (r *StopwatchRepository) ListTimers(ctx context.Context, programID, courseID string) ([]idos.ActiveTimerIDO, error) {
	var rows []idos.ActiveTimerIDO
	q := r.db.gorm.WithContext(ctx).Where("program_id = ?", programID)
	if courseID != "" {
		q = q.Where("course_id = ?", courseID)
	}
	if err := q.Order("started_at DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *StopwatchRepository) StartTimer(ctx context.Context, t idos.ActiveTimerIDO) (idos.ActiveTimerIDO, error) {
	err := r.db.gorm.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "program_id"}, {Name: "lesson_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"course_id", "started_at"}),
	}).Create(&t).Error
	if err != nil {
		return idos.ActiveTimerIDO{}, err
	}
	return t, nil
}

func (r *StopwatchRepository) StopTimerAndCreateSession(
	ctx context.Context,
	programID, lessonID string,
	buildSession func(timer idos.ActiveTimerIDO) idos.StudySessionIDO,
) (idos.StudySessionIDO, error) {
	var saved idos.StudySessionIDO
	err := r.db.gorm.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing idos.ActiveTimerIDO
		err := tx.Where("program_id = ? AND lesson_id = ?", programID, lessonID).
			First(&existing).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return domain.ErrNotFound
		}
		if err != nil {
			return err
		}

		if err := tx.Where("program_id = ? AND lesson_id = ?", programID, lessonID).
			Delete(&idos.ActiveTimerIDO{}).Error; err != nil {
			return err
		}

		sess := buildSession(existing)
		if err := tx.Create(&sess).Error; err != nil {
			return err
		}
		saved = sess
		return nil
	})
	if err != nil {
		return idos.StudySessionIDO{}, err
	}
	return saved, nil
}
