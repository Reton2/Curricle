package progress

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves lesson/objective mastery progress endpoints.
type Handler struct {
	svc domain.ProgressService
}

// NewHandler constructs a progress Handler backed by the given ProgressService.
func NewHandler(svc domain.ProgressService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts progress endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/progress", h.List)
	rg.PUT("/progress", h.Upsert)
}

// List godoc
// @Summary      List objective progress
// @Description  Returns recorded lesson/objective mastery progress, optionally filtered by courseId
// @Tags         progress
// @Produce      json
// @Param        courseId  query     string  false  "Optional course ID filter"
// @Success      200       {object}  dtos.ProgressListResponse
// @Failure      500       {object}  dtos.ErrorResponse
// @Router       /progress [get]
func (h *Handler) List(c *gin.Context) {
	rows, err := h.svc.List(c.Request.Context(), c.Query("courseId"))
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.ProgressListResponse{Progress: rows})
}

// Upsert godoc
// @Summary      Upsert objective progress
// @Description  Creates or updates mastery status and optional confidence (1-5) for a lesson
// @Tags         progress
// @Accept       json
// @Produce      json
// @Param        body  body      dtos.UpsertProgressRequest  true  "Progress payload"
// @Success      200   {object}  dtos.ProgressSavedResponse
// @Failure      400   {object}  dtos.ErrorResponse
// @Failure      500   {object}  dtos.ErrorResponse
// @Router       /progress [put]
func (h *Handler) Upsert(c *gin.Context) {
	var req dtos.UpsertProgressRequest
	if !respond.BindJSON(c, &req) {
		return
	}
	saved, err := h.svc.Upsert(c.Request.Context(), req)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.ProgressSavedResponse{Saved: saved})
}
