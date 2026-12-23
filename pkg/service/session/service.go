package session

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
	"github.com/Reton2/Curricle/pkg/service/validate"
)

// Service implements domain.SessionService.
type Service struct {
	curriculum domain.CurriculumRepository
	repo       domain.SessionRepository
	now        func() time.Time
}

// New constructs a domain.SessionService.
func New(curr domain.CurriculumRepository, repo domain.SessionRepository) domain.SessionService {
	return &Service{
		curriculum: curr,
		repo:       repo,
		now:        func() time.Time { return time.Now().UTC() },
	}
}

func (s *Service) List(ctx context.Context, courseID string) ([]dtos.StudySession, error) {
	rows, err := s.repo.ListSessions(ctx, s.curriculum.Program().ID, strings.TrimSpace(courseID))
	if err != nil {
		return nil, err
	}
	return idos.ToDTOs[dtos.StudySession](rows), nil
}

func (s *Service) Create(ctx context.Context, req dtos.SessionRequest) (dtos.StudySession, error) {
	courseID, notes, err := s.validateRequest(req)
	if err != nil {
		return dtos.StudySession{}, err
	}

	ido := (idos.StudySessionIDO{}).FromDTO(dtos.StudySession{
		ProgramID:   s.curriculum.Program().ID,
		CourseID:    courseID,
		LessonID:    req.LessonID,
		Minutes:     req.Minutes,
		SessionDate: req.SessionDate,
		Notes:       notes,
		CreatedAt:   s.now(),
	})
	saved, err := s.repo.CreateSession(ctx, ido)
	if err != nil {
		return dtos.StudySession{}, err
	}
	return saved.ToDTO(), nil
}

func (s *Service) Update(ctx context.Context, id int64, req dtos.SessionRequest) (dtos.StudySession, error) {
	if id < 1 {
		return dtos.StudySession{}, fmt.Errorf("%w: id must be positive", domain.ErrInvalidInput)
	}
	courseID, notes, err := s.validateRequest(req)
	if err != nil {
		return dtos.StudySession{}, err
	}

	ido := (idos.StudySessionIDO{}).FromDTO(dtos.StudySession{
		ID:          id,
		ProgramID:   s.curriculum.Program().ID,
		CourseID:    courseID,
		LessonID:    req.LessonID,
		Minutes:     req.Minutes,
		SessionDate: req.SessionDate,
		Notes:       notes,
	})
	updated, err := s.repo.UpdateSession(ctx, ido)
	if err != nil {
		return dtos.StudySession{}, err
	}
	return updated.ToDTO(), nil
}

func (s *Service) Delete(ctx context.Context, id int64) (dtos.StudySession, error) {
	if id < 1 {
		return dtos.StudySession{}, fmt.Errorf("%w: id must be positive", domain.ErrInvalidInput)
	}
	deleted, err := s.repo.DeleteSession(ctx, s.curriculum.Program().ID, id)
	if err != nil {
		return dtos.StudySession{}, err
	}
	return deleted.ToDTO(), nil
}

func (s *Service) validateRequest(req dtos.SessionRequest) (string, *string, error) {
	courseID, err := validate.ResolveLessonCourse(s.curriculum, req.LessonID, "lessonId")
	if err != nil {
		return "", nil, err
	}
	if req.Minutes < 1 || req.Minutes > 720 {
		return "", nil, fmt.Errorf("%w: minutes must be between 1 and 720", domain.ErrInvalidInput)
	}
	if !validate.DatePattern.MatchString(req.SessionDate) {
		return "", nil, fmt.Errorf("%w: sessionDate must be YYYY-MM-DD", domain.ErrInvalidInput)
	}
	var notes *string
	if req.Notes != nil {
		trimmed := strings.TrimSpace(*req.Notes)
		if len(trimmed) > 1000 {
			return "", nil, fmt.Errorf("%w: notes exceeds 1000 characters", domain.ErrInvalidInput)
		}
		if trimmed != "" {
			notes = &trimmed
		}
	}
	return courseID, notes, nil
}
