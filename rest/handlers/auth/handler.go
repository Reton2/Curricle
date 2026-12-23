package auth

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// Handler serves authentication and OAuth/OIDC session endpoints.
// Scaffolds the auth surface for upcoming OAuth BFF integration.
type Handler struct{}

// NewHandler constructs an auth Handler.
func NewHandler() *Handler {
	return &Handler{}
}

// RegisterRoutes mounts authentication endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	group := rg.Group("/auth")
	group.GET("/status", h.Status)
}

// Status godoc
// @Summary      Authentication status
// @Description  Reports whether authentication is enabled and whether the current session is authenticated
// @Tags         auth
// @Produce      json
// @Success      200  {object}  dtos.AuthStatusResponse
// @Router       /auth/status [get]
func (h *Handler) Status(c *gin.Context) {
	c.JSON(http.StatusOK, dtos.AuthStatusResponse{
		Enabled:       false,
		Authenticated: false,
	})
}
