package service

import "github.com/Reton2/Curricle/pkg/domain"

// Services is a dependency container of itemized domain service interfaces.
// Construction and wiring happen at the composition root (CLI, REST, MCP, tests).
type Services struct {
	Health     domain.HealthService
	Curriculum domain.CurriculumService
	Progress   domain.ProgressService
	Session    domain.SessionService
	Stopwatch  domain.StopwatchService
	Checkpoint domain.CheckpointService
	Stats      domain.StatsService
}
