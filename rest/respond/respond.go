package respond

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"

	"github.com/Reton2/Curricle/pkg/domain"
)

const maxBodyBytes = 1 << 20 // 1 MiB

// BindJSON strictly decodes a single JSON object up to 1 MiB, rejecting unknown
// fields or trailing data. Aborts with 400 and returns false on failure.
func BindJSON(c *gin.Context, dst any) bool {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxBodyBytes)
	dec := json.NewDecoder(c.Request.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON body"})
		return false
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Unexpected trailing JSON data"})
		return false
	}
	return true
}

// ParamID parses a positive int64 route parameter. Aborts with 400 on error.
func ParamID(c *gin.Context, param string) (int64, bool) {
	id, err := strconv.ParseInt(c.Param(param), 10, 64)
	if err != nil || id < 1 {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid numeric id"})
		return 0, false
	}
	return id, true
}

// ServiceError maps domain errors to HTTP status codes and logs unexpected 500s
// using the request-scoped zerologger stored in context.
func ServiceError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, domain.ErrNotFound):
		c.AbortWithStatusJSON(http.StatusNotFound, gin.H{"error": "Not found"})
	case errors.Is(err, domain.ErrInvalidInput):
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	default:
		zerolog.Ctx(c.Request.Context()).Error().
			Err(err).
			Msg("internal service error")
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
	}
}
