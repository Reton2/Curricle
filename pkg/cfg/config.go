package cfg

import (
	"fmt"
	"os"
	"strings"

	"gopkg.in/yaml.v3"
)

// Config holds client-agnostic configuration shared across all Curricle runtimes
// (REST, MCP, CLI, etc.). Transport-specific settings live in their own packages.
type Config struct {
	Database   DatabaseConfig   `yaml:"database"`
	Curriculum CurriculumConfig `yaml:"curriculum"`
	Log        LogConfig        `yaml:"log"`
}

// DatabaseConfig configures the tracking database connector.
type DatabaseConfig struct {
	Driver string `yaml:"driver"` // "sqlite" (default), future: "postgres"
	DSN    string `yaml:"dsn"`
}

// CurriculumConfig configures the curriculum YAML filesystem source.
type CurriculumConfig struct {
	Dir       string `yaml:"dir"`
	RemoteDir string `yaml:"remote_dir"`
	URL       string `yaml:"url"`
	Token     string `yaml:"token"`
}

// LogConfig configures structured logging.
type LogConfig struct {
	Level  string `yaml:"level"`  // debug | info | warn | error
	Format string `yaml:"format"` // text | json
}

// Default returns sensible defaults suitable for local development and Docker.
func Default() Config {
	return Config{
		Database: DatabaseConfig{
			Driver: "sqlite",
			DSN:    "file:./data/curricle.db",
		},
		Curriculum: CurriculumConfig{
			Dir:       "./examples/sample-curriculum",
			RemoteDir: "./data/remote-curriculum",
		},
		Log: LogConfig{
			Level:  "info",
			Format: "text",
		},
	}
}

// Load reads an optional YAML config file (if path != "") and overlays environment variables.
func Load(path string, getenv func(string) string) (Config, error) {
	c := Default()
	if strings.TrimSpace(path) != "" {
		raw, err := os.ReadFile(path)
		if err != nil {
			return Config{}, fmt.Errorf("read config %s: %w", path, err)
		}
		if err := yaml.Unmarshal(raw, &c); err != nil {
			return Config{}, fmt.Errorf("parse config %s: %w", path, err)
		}
	}

	if getenv == nil {
		getenv = os.Getenv
	}
	applyEnv(&c, getenv)
	return c, nil
}

func applyEnv(c *Config, getenv func(string) string) {
	if v := strings.TrimSpace(getenv("DATABASE_DRIVER")); v != "" {
		c.Database.Driver = v
	}
	if v := strings.TrimSpace(getenv("DATABASE_URL")); v != "" {
		c.Database.DSN = v
	}
	if v := strings.TrimSpace(getenv("CURRICULUM_DIR")); v != "" {
		c.Curriculum.Dir = v
	}
	if v := strings.TrimSpace(getenv("CURRICULUM_REMOTE_DIR")); v != "" {
		c.Curriculum.RemoteDir = v
	}
	if v := strings.TrimSpace(getenv("CURRICULUM_URL")); v != "" {
		c.Curriculum.URL = v
	}
	if v := strings.TrimSpace(getenv("CURRICULUM_TOKEN")); v != "" {
		c.Curriculum.Token = v
	}
	if v := strings.TrimSpace(getenv("LOG_LEVEL")); v != "" {
		c.Log.Level = v
	}
	if v := strings.TrimSpace(getenv("LOG_FORMAT")); v != "" {
		c.Log.Format = v
	}
}

// EffectiveBaseDir returns RemoteDir when URL is configured, otherwise Dir.
func (c CurriculumConfig) EffectiveBaseDir() string {
	if strings.TrimSpace(c.URL) != "" {
		if strings.TrimSpace(c.RemoteDir) != "" {
			return c.RemoteDir
		}
		return "./data/remote-curriculum"
	}
	if strings.TrimSpace(c.Dir) != "" {
		return c.Dir
	}
	return "./examples/sample-curriculum"
}
