package checkpoint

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

// Service implements domain.CheckpointService.
type Service struct {
	curriculum domain.CurriculumRepository
	repo       domain.CheckpointRepository
	now        func() time.Time
}

// New constructs a domain.CheckpointService.
func New(curr domain.CurriculumRepository, repo domain.CheckpointRepository) domain.CheckpointService {
	return &Service{
		curriculum: curr,
		repo:       repo,
		now:        func() time.Time { return time.Now().UTC() },
	}
}

func (s *Service) List(ctx context.Context, courseID, objectiveID string) ([]dtos.CheckpointLog, error) {
	trimmedObj := strings.TrimSpace(objectiveID)
	trimmedCourse := strings.TrimSpace(courseID)

	rows, err := s.repo.ListCheckpoints(ctx, s.curriculum.Program().ID, trimmedObj)
	if err != nil {
		return nil, err
	}
	if trimmedCourse == "" || trimmedObj != "" {
		return idos.ToDTOs[dtos.CheckpointLog](rows), nil
	}

	filtered := make([]dtos.CheckpointLog, 0, len(rows))
	for _, r := range rows {
		if owner, ok := s.curriculum.LessonCourseID(r.ObjectiveID); ok && owner == trimmedCourse {
			filtered = append(filtered, r.ToDTO())
		}
	}
	return filtered, nil
}

func (s *Service) Create(ctx context.Context, req dtos.CreateCheckpointRequest) (dtos.CheckpointLog, error) {
	if err := validate.ID("objectiveId", req.ObjectiveID); err != nil {
		return dtos.CheckpointLog{}, err
	}
	if _, ok := s.curriculum.LessonCourseID(req.ObjectiveID); !ok {
		return dtos.CheckpointLog{}, fmt.Errorf("%w: unknown objectiveId %q", domain.ErrInvalidInput, req.ObjectiveID)
	}

	var reflection *string
	if req.Reflection != nil {
		trimmed := strings.TrimSpace(*req.Reflection)
		if len(trimmed) > 2000 {
			return dtos.CheckpointLog{}, fmt.Errorf("%w: reflection exceeds 2000 characters", domain.ErrInvalidInput)
		}
		if trimmed != "" {
			reflection = &trimmed
		}
	}

	ido := (idos.CheckpointLogIDO{}).FromDTO(dtos.CheckpointLog{
		ProgramID:   s.curriculum.Program().ID,
		ObjectiveID: req.ObjectiveID,
		Passed:      req.Passed,
		Reflection:  reflection,
		LoggedAt:    s.now(),
	})
	saved, err := s.repo.CreateCheckpoint(ctx, ido)
	if err != nil {
		return dtos.CheckpointLog{}, err
	}
	return saved.ToDTO(), nil
}

func (s *Service) Delete(ctx context.Context, id int64) (dtos.CheckpointLog, error) {
	if id < 1 {
		return dtos.CheckpointLog{}, fmt.Errorf("%w: id must be positive", domain.ErrInvalidInput)
	}
	deleted, err := s.repo.DeleteCheckpoint(ctx, s.curriculum.Program().ID, id)
	if err != nil {
		return dtos.CheckpointLog{}, err
	}
	return deleted.ToDTO(), nil
}
