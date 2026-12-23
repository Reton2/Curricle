package middleware

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

type etagResponseWriter struct {
	gin.ResponseWriter
	body   bytes.Buffer
	status int
}

func (w *etagResponseWriter) WriteHeader(code int) {
	w.status = code
}

func (w *etagResponseWriter) Write(b []byte) (int, error) {
	if w.status == 0 {
		w.status = http.StatusOK
	}
	return w.body.Write(b)
}

func (w *etagResponseWriter) WriteString(s string) (int, error) {
	return w.Write([]byte(s))
}

func (w *etagResponseWriter) Status() int {
	if w.status == 0 {
		return http.StatusOK
	}
	return w.status
}

func ifNoneMatchMatches(header, etag string) bool {
	if header == "" {
		return false
	}
	for _, part := range strings.Split(header, ",") {
		candidate := strings.TrimSpace(part)
		if candidate == "*" || candidate == etag {
			return true
		}
		if strings.TrimPrefix(candidate, "W/") == etag {
			return true
		}
	}
	return false
}

// ETag computes a strong ETag from the SHA-256 hash of the serialized 200 OK GET
// response body so any payload or DTO schema change invalidates caches automatically.
func ETag() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Method != http.MethodGet {
			c.Next()
			return
		}

		orig := c.Writer
		buf := &etagResponseWriter{ResponseWriter: orig}
		c.Writer = buf

		c.Next()

		c.Writer = orig
		status := buf.Status()
		payload := buf.body.Bytes()

		if status == http.StatusOK && len(payload) > 0 {
			sum := sha256.Sum256(payload)
			etag := `"` + hex.EncodeToString(sum[:16]) + `"`
			orig.Header().Set("ETag", etag)
			orig.Header().Set("Cache-Control", "public, max-age=60")
			if ifNoneMatchMatches(c.GetHeader("If-None-Match"), etag) {
				orig.WriteHeader(http.StatusNotModified)
				return
			}
		}

		orig.WriteHeader(status)
		if len(payload) > 0 {
			_, _ = orig.Write(payload)
		}
	}
}
