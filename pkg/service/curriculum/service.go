package curriculum

import (
	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// Service implements domain.CurriculumService.
type Service struct {
	repo domain.CurriculumRepository
}

// New constructs a domain.CurriculumService.
func New(repo domain.CurriculumRepository) domain.CurriculumService {
	return &Service{repo: repo}
}

func (s *Service) Program() dtos.Program {
	return s.repo.Program().ToDTO()
}

func (s *Service) Courses() []dtos.Course {
	return idos.ToDTOs[dtos.Course](s.repo.Courses())
}

func (s *Service) CourseBySlug(slug string) (dtos.Course, error) {
	c, err := s.repo.CourseBySlug(slug)
	if err != nil {
		return dtos.Course{}, err
	}
	return c.ToDTO(), nil
}

func (s *Service) CourseByID(id string) (dtos.Course, error) {
	c, err := s.repo.CourseByID(id)
	if err != nil {
		return dtos.Course{}, err
	}
	return c.ToDTO(), nil
}

func (s *Service) Resources() []dtos.IndexedResource {
	return idos.ToDTOs[dtos.IndexedResource](s.repo.IndexedResources())
}
