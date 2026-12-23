// Package rest exposes the Curricle domain services over a Gin HTTP API.
//
// @title           Curricle API
// @version         1.0
// @description     Curriculum as code REST API for YAML-defined syllabi, mastery progress, study sessions, stopwatches, checkpoints, and statistics.
// @servers         /api/v1
package rest

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"

	"github.com/Reton2/Curricle/pkg/service"
	"github.com/Reton2/Curricle/rest/docs" // registers generated OpenAPI 3.1 spec
	"github.com/Reton2/Curricle/rest/handlers/auth"
	"github.com/Reton2/Curricle/rest/handlers/checkpoint"
	"github.com/Reton2/Curricle/rest/handlers/curriculum"
	"github.com/Reton2/Curricle/rest/handlers/health"
	"github.com/Reton2/Curricle/rest/handlers/progress"
	"github.com/Reton2/Curricle/rest/handlers/session"
	"github.com/Reton2/Curricle/rest/handlers/stats"
	"github.com/Reton2/Curricle/rest/handlers/stopwatch"
	"github.com/Reton2/Curricle/rest/middleware"
)

// RouteRegistrar is implemented by each domain REST handler package.
type RouteRegistrar interface {
	RegisterRoutes(rg *gin.RouterGroup)
}

// Server composes all domain Gin handlers behind zerolog context logging, recovery, and security middleware.
type Server struct {
	cfg    Config
	engine *gin.Engine
}

// NewServer constructs a Gin HTTP server wiring every itemized domain handler onto /api/v1
// and serving interactive Swagger UI at /swagger/index.html.
func NewServer(svcs service.Services, cfg Config, baseLogger zerolog.Logger) *Server {
	gin.SetMode(gin.ReleaseMode)
	engine := gin.New()
	engine.Use(
		middleware.ContextLogger(baseLogger),
		middleware.Recover(),
		middleware.Security(middleware.SecurityOptions{
			AppHost:    cfg.AppHost,
			CORSOrigin: cfg.CORSOrigin,
		}),
	)

	swaggerHandler := ginSwagger.WrapHandler(swaggerFiles.Handler)
	engine.GET("/swagger/*any", func(c *gin.Context) {
		if c.Param("any") == "/doc.json" {
			c.Data(http.StatusOK, "application/json; charset=utf-8", []byte(docs.SwaggerInfo.ReadDoc()))
			return
		}
		swaggerHandler(c)
	})

	v1 := engine.Group("/api/v1")

	currGroup := v1.Group("", middleware.ETag())
	curriculum.NewHandler(svcs.Curriculum).RegisterRoutes(currGroup)

	registrars := []RouteRegistrar{
		health.NewHandler(svcs.Health),
		auth.NewHandler(),
		progress.NewHandler(svcs.Progress),
		session.NewHandler(svcs.Session),
		stopwatch.NewHandler(svcs.Stopwatch),
		checkpoint.NewHandler(svcs.Checkpoint),
		stats.NewHandler(svcs.Stats),
	}
	for _, r := range registrars {
		r.RegisterRoutes(v1)
	}

	registerSPA(engine, cfg.StaticDir)

	return &Server{
		cfg:    cfg,
		engine: engine,
	}
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.engine.ServeHTTP(w, r)
}

// HTTPServer returns a configured *http.Server with production timeouts.
func (s *Server) HTTPServer() *http.Server {
	return &http.Server{
		Addr:              s.cfg.Addr(),
		Handler:           s.engine,
		ReadHeaderTimeout: s.cfg.ReadHeaderTimeout,
		ReadTimeout:       s.cfg.ReadTimeout,
		WriteTimeout:      s.cfg.WriteTimeout,
		IdleTimeout:       s.cfg.IdleTimeout,
	}
}
