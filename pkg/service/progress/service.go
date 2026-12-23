package progress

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

// Service implements domain.ProgressService.
type Service struct {
	curriculum domain.CurriculumRepository
	repo       domain.ProgressRepository
	now        func() time.Time
}

// New constructs a domain.ProgressService.
func New(curr domain.CurriculumRepository, repo domain.ProgressRepository) domain.ProgressService {
	return &Service{
		curriculum: curr,
		repo:       repo,
		now:        func() time.Time { return time.Now().UTC() },
	}
}

func (s *Service) List(ctx context.Context, courseID string) ([]dtos.ObjectiveProgress, error) {
	rows, err := s.repo.ListProgress(ctx, s.curriculum.Program().ID, strings.TrimSpace(courseID))
	if err != nil {
		return nil, err
	}
	return idos.ToDTOs[dtos.ObjectiveProgress](rows), nil
}

func (s *Service) Upsert(ctx context.Context, req dtos.UpsertProgressRequest) (dtos.ObjectiveProgress, error) {
	courseID, err := validate.ResolveLessonCourse(s.curriculum, req.ObjectiveID, "objectiveId")
	if err != nil {
		return dtos.ObjectiveProgress{}, err
	}
	if !req.Status.Valid() {
		return dtos.ObjectiveProgress{}, fmt.Errorf("%w: invalid status %q", domain.ErrInvalidInput, req.Status)
	}
	if req.Confidence != nil && (*req.Confidence < 1 || *req.Confidence > 5) {
		return dtos.ObjectiveProgress{}, fmt.Errorf("%w: confidence must be between 1 and 5", domain.ErrInvalidInput)
	}

	now := s.now()
	var completedAt *time.Time
	if req.Status == dtos.StatusDone {
		completedAt = &now
	}

	ido := (idos.ObjectiveProgressIDO{}).FromDTO(dtos.ObjectiveProgress{
		ProgramID:   s.curriculum.Program().ID,
		ObjectiveID: req.ObjectiveID,
		CourseID:    courseID,
		Status:      req.Status,
		Confidence:  req.Confidence,
		CompletedAt: completedAt,
		UpdatedAt:   now,
	})
	saved, err := s.repo.UpsertProgress(ctx, ido)
	if err != nil {
		return dtos.ObjectiveProgress{}, err
	}
	return saved.ToDTO(), nil
}
