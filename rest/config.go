package rest

import (
	"fmt"
	"os"
	"strings"
	"time"

	"gopkg.in/yaml.v3"
)

// Config holds REST-server-specific configuration.
// It is intentionally separate from pkg/cfg so the SDK remains transport-agnostic.
type Config struct {
	Bind              string        `yaml:"bind"`
	Port              string        `yaml:"port"`
	AppHost           string        `yaml:"app_host"`
	CORSOrigin        string        `yaml:"cors_origin"`
	StaticDir         string        `yaml:"static_dir"`
	ReadHeaderTimeout time.Duration `yaml:"read_header_timeout"`
	ReadTimeout       time.Duration `yaml:"read_timeout"`
	WriteTimeout      time.Duration `yaml:"write_timeout"`
	IdleTimeout       time.Duration `yaml:"idle_timeout"`
}

// Addr returns host:port suitable for http.Server.Addr.
func (c Config) Addr() string {
	return fmt.Sprintf("%s:%s", c.Bind, c.Port)
}

// DefaultConfig returns production-safe defaults for the REST HTTP server.
func DefaultConfig() Config {
	return Config{
		Bind:              "127.0.0.1",
		Port:              "8080",
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
}

type configFileEnvelope struct {
	REST Config `yaml:"rest"`
}

// LoadConfig reads the "rest:" section from an optional YAML config file and
// overlays environment variables (APP_BIND, APP_PORT, APP_HOST, CORS_ORIGIN).
func LoadConfig(path string, getenv func(string) string) (Config, error) {
	c := DefaultConfig()
	if strings.TrimSpace(path) != "" {
		raw, err := os.ReadFile(path)
		if err != nil {
			return Config{}, fmt.Errorf("read rest config %s: %w", path, err)
		}
		env := configFileEnvelope{REST: c}
		if err := yaml.Unmarshal(raw, &env); err != nil {
			return Config{}, fmt.Errorf("parse rest config %s: %w", path, err)
		}
		c = env.REST
	}
	if getenv == nil {
		getenv = os.Getenv
	}
	if v := strings.TrimSpace(getenv("APP_BIND")); v != "" {
		c.Bind = v
	}
	if v := strings.TrimSpace(getenv("APP_PORT")); v != "" {
		c.Port = v
	}
	if v := strings.TrimSpace(getenv("APP_HOST")); v != "" {
		c.AppHost = v
	}
	if v := strings.TrimSpace(getenv("CORS_ORIGIN")); v != "" {
		c.CORSOrigin = v
	}
	if v := strings.TrimSpace(getenv("STATIC_DIR")); v != "" {
		c.StaticDir = v
	}
	return c, nil
}
