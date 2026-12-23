package health

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"

	"github.com/Reton2/Curricle/pkg/domain"
	_ "github.com/Reton2/Curricle/pkg/dtos" // referenced by Swagger annotations
)

// Handler serves operational health and readiness endpoints.
type Handler struct {
	svc domain.HealthService
}

// NewHandler constructs a health Handler backed by the given HealthService.
func NewHandler(svc domain.HealthService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts the health endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/health", h.Check)
}

// Check godoc
// @Summary      Health check
// @Description  Verifies database connectivity and loaded curriculum status
// @Tags         health
// @Produce      json
// @Success      200  {object}  dtos.HealthStatus
// @Failure      503  {object}  dtos.ErrorResponse
// @Router       /health [get]
func (h *Handler) Check(c *gin.Context) {
	status, err := h.svc.Check(c.Request.Context())
	if err != nil {
		zerolog.Ctx(c.Request.Context()).Error().Err(err).Msg("health check failed")
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"status":  "error",
			"message": "Health check failed",
		})
		return
	}
	c.JSON(http.StatusOK, status)
}
