package health

import (
	"context"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
)

// Service implements domain.HealthService.
type Service struct {
	curriculum domain.CurriculumRepository
	repo       domain.HealthRepository
}

// New constructs a domain.HealthService.
func New(curr domain.CurriculumRepository, repo domain.HealthRepository) domain.HealthService {
	return &Service{curriculum: curr, repo: repo}
}

// Check verifies persistence connectivity and returns active curriculum summary.
func (s *Service) Check(ctx context.Context) (dtos.HealthStatus, error) {
	if err := s.repo.Ping(ctx); err != nil {
		return dtos.HealthStatus{Status: "error"}, err
	}
	return dtos.HealthStatus{
		Status:    "ok",
		ProgramID: s.curriculum.Program().ID,
		Courses:   len(s.curriculum.Courses()),
	}, nil
}
