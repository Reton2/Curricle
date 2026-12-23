package stats

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves aggregated program and course progress statistics endpoints.
type Handler struct {
	svc domain.StatsService
}

// NewHandler constructs a stats Handler backed by the given StatsService.
func NewHandler(svc domain.StatsService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts statistics endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/stats", h.Get)
}

// Get godoc
// @Summary      Get program statistics
// @Description  Returns overall and per-course completion percentages, logged minutes, active timers, and prerequisite readiness
// @Tags         stats
// @Produce      json
// @Success      200  {object}  dtos.StatsResponse
// @Failure      500  {object}  dtos.ErrorResponse
// @Router       /stats [get]
func (h *Handler) Get(c *gin.Context) {
	summary, err := h.svc.Get(c.Request.Context())
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.StatsResponse{Stats: summary})
}
