package middleware

import (
	"net/http"
	"runtime/debug"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"
)

// ContextLogger attaches a request-scoped zerologger (with method and path)
// into c.Request's context so downstream handlers and services can call zerolog.Ctx(ctx)
// without threading a logger parameter everywhere.
func ContextLogger(base zerolog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		reqLogger := base.With().
			Str("method", c.Request.Method).
			Str("path", c.Request.URL.Path).
			Logger()

		c.Request = c.Request.WithContext(reqLogger.WithContext(c.Request.Context()))

		start := time.Now()
		c.Next()

		if c.Request.URL.Path == "/api/v1/health" && c.Writer.Status() < http.StatusBadRequest {
			return
		}

		reqLogger.Info().
			Int("status", c.Writer.Status()).
			Int64("duration_ms", time.Since(start).Milliseconds()).
			Msg("http request")
	}
}

// Recover catches panics in downstream handlers, logs the stack trace, and returns 500 JSON.
func Recover() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if rec := recover(); rec != nil {
				zerolog.Ctx(c.Request.Context()).Error().
					Interface("panic", rec).
					Bytes("stack", debug.Stack()).
					Msg("http handler panic")
				c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
					"error": "Internal server error",
				})
			}
		}()
		c.Next()
	}
}
