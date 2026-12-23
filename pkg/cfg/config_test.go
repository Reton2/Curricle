package cfg

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadYAMLAndEnvOverrides(t *testing.T) {
	tmp := t.TempDir()
	cfgFile := filepath.Join(tmp, "config.yaml")
	yamlBody := `
database:
  driver: sqlite
  dsn: file:/tmp/yaml.db
curriculum:
  dir: /yaml/curriculum
log:
  level: debug
  format: json
`
	if err := os.WriteFile(cfgFile, []byte(yamlBody), 0o644); err != nil {
		t.Fatal(err)
	}

	env := map[string]string{
		"DATABASE_URL": "file:/tmp/env.db",
		"LOG_LEVEL":    "warn",
	}
	loaded, err := Load(cfgFile, func(k string) string { return env[k] })
	if err != nil {
		t.Fatalf("Load failed: %v", err)
	}
	if loaded.Database.DSN != "file:/tmp/env.db" {
		t.Fatalf("expected env override for DSN, got %q", loaded.Database.DSN)
	}
	if loaded.Curriculum.Dir != "/yaml/curriculum" {
		t.Fatalf("expected yaml curriculum dir, got %q", loaded.Curriculum.Dir)
	}
	if loaded.Log.Level != "warn" || loaded.Log.Format != "json" {
		t.Fatalf("unexpected log config: %+v", loaded.Log)
	}
}
