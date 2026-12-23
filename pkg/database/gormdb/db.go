package gormdb

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"github.com/Reton2/Curricle/pkg/idos"
)

// DB wraps a *gorm.DB connection shared across per-table GORM repositories.
// Works with any GORM dialector (SQLite, Postgres, MySQL, etc.).
type DB struct {
	gorm *gorm.DB
}

// NewDB wraps an existing *gorm.DB (e.g. Postgres or SQLite) and runs AutoMigrate.
func NewDB(db *gorm.DB) (*DB, error) {
	if err := db.AutoMigrate(
		&idos.ObjectiveProgressIDO{},
		&idos.StudySessionIDO{},
		&idos.ActiveTimerIDO{},
		&idos.CheckpointLogIDO{},
	); err != nil {
		return nil, fmt.Errorf("auto-migrate schema: %w", err)
	}
	return &DB{gorm: db}, nil
}

// OpenSQLite opens a pure-Go SQLite database (no CGO), configures production
// SQLite pragmas (WAL, busy_timeout, foreign_keys, single writer connection),
// and runs AutoMigrate.
func OpenSQLite(dsn string) (*DB, error) {
	cleaned := strings.TrimPrefix(strings.TrimSpace(dsn), "file:")
	if cleaned == "" {
		cleaned = "./data/curricle.db"
	}
	inMemory := cleaned == ":memory:" || strings.HasPrefix(cleaned, ":memory:")
	if !inMemory {
		dir := filepath.Dir(cleaned)
		if dir != "" && dir != "." {
			if err := os.MkdirAll(dir, 0o755); err != nil {
				return nil, fmt.Errorf("create db directory %s: %w", dir, err)
			}
		}
	}

	db, err := gorm.Open(sqlite.Open(cleaned), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		return nil, fmt.Errorf("open sqlite %q: %w", cleaned, err)
	}

	if err := configureSQLitePragmas(db, inMemory); err != nil {
		return nil, err
	}

	return NewDB(db)
}

func configureSQLitePragmas(db *gorm.DB, inMemory bool) error {
	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("get underlying sql.DB: %w", err)
	}
	sqlDB.SetMaxOpenConns(1)

	pragmas := []string{
		"PRAGMA foreign_keys = ON;",
		"PRAGMA busy_timeout = 5000;",
	}
	if !inMemory {
		pragmas = append(pragmas, "PRAGMA journal_mode = WAL;")
	}
	for _, stmt := range pragmas {
		if err := db.Exec(stmt).Error; err != nil {
			return fmt.Errorf("apply %s: %w", stmt, err)
		}
	}
	return nil
}

// Close closes the underlying database connection pool.
func (d *DB) Close() error {
	sqlDB, err := d.gorm.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}
