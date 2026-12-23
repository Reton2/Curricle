package gormdb

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

// SessionRepository implements domain.SessionRepository for the study_sessions table.
type SessionRepository struct {
	db *DB
}

// NewSessionRepository constructs a domain.SessionRepository.
func NewSessionRepository(db *DB) domain.SessionRepository {
	return &SessionRepository{db: db}
}

func (r *SessionRepository) ListSessions(ctx context.Context, programID, courseID string) ([]idos.StudySessionIDO, error) {
	var rows []idos.StudySessionIDO
	q := r.db.gorm.WithContext(ctx).Where("program_id = ?", programID)
	if courseID != "" {
		q = q.Where("course_id = ?", courseID)
	}
	if err := q.Order("session_date DESC, id DESC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *SessionRepository) CreateSession(ctx context.Context, s idos.StudySessionIDO) (idos.StudySessionIDO, error) {
	if err := r.db.gorm.WithContext(ctx).Create(&s).Error; err != nil {
		return idos.StudySessionIDO{}, err
	}
	return s, nil
}

func (r *SessionRepository) UpdateSession(ctx context.Context, s idos.StudySessionIDO) (idos.StudySessionIDO, error) {
	var existing idos.StudySessionIDO
	err := r.db.gorm.WithContext(ctx).
		Where("id = ? AND program_id = ?", s.ID, s.ProgramID).
		First(&existing).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return idos.StudySessionIDO{}, domain.ErrNotFound
	}
	if err != nil {
		return idos.StudySessionIDO{}, err
	}

	existing.CourseID = s.CourseID
	existing.LessonID = s.LessonID
	existing.Minutes = s.Minutes
	existing.SessionDate = s.SessionDate
	existing.Notes = s.Notes

	if err := r.db.gorm.WithContext(ctx).Save(&existing).Error; err != nil {
		return idos.StudySessionIDO{}, err
	}
	return existing, nil
}

func (r *SessionRepository) DeleteSession(ctx context.Context, programID string, id int64) (idos.StudySessionIDO, error) {
	var existing idos.StudySessionIDO
	err := r.db.gorm.WithContext(ctx).
		Where("id = ? AND program_id = ?", id, programID).
		First(&existing).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return idos.StudySessionIDO{}, domain.ErrNotFound
	}
	if err != nil {
		return idos.StudySessionIDO{}, err
	}
	if err := r.db.gorm.WithContext(ctx).Delete(&existing).Error; err != nil {
		return idos.StudySessionIDO{}, err
	}
	return existing, nil
}
