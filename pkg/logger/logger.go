package logger

import (
	"io"
	"os"
	"strings"
	"time"

	"github.com/rs/zerolog"
	zlog "github.com/rs/zerolog/log"

	"github.com/Reton2/Curricle/pkg/cfg"
)

// New builds a zerolog.Logger from client-agnostic LogConfig.
// If out is nil, os.Stdout is used.
func New(c cfg.LogConfig, out io.Writer) zerolog.Logger {
	if out == nil {
		out = os.Stdout
	}
	level := ParseLevel(c.Level)

	w := out
	if !strings.EqualFold(c.Format, "json") {
		w = zerolog.ConsoleWriter{Out: out, TimeFormat: time.RFC3339}
	}

	return zerolog.New(w).Level(level).With().Timestamp().Logger()
}

// ConfigureGlobal installs l as both zerolog's global logger and DefaultContextLogger
// so zerolog.Ctx(ctx) always returns a configured logger even when no request logger is attached.
func ConfigureGlobal(l zerolog.Logger) {
	zlog.Logger = l
	zerolog.DefaultContextLogger = &l
}

// ParseLevel converts a string level ("debug", "info", "warn", "error", "disabled") to zerolog.Level.
func ParseLevel(raw string) zerolog.Level {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "debug":
		return zerolog.DebugLevel
	case "warn", "warning":
		return zerolog.WarnLevel
	case "error":
		return zerolog.ErrorLevel
	case "disabled", "none":
		return zerolog.Disabled
	default:
		return zerolog.InfoLevel
	}
}
