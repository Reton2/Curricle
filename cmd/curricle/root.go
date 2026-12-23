package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/cfg"
	"github.com/Reton2/Curricle/pkg/database/gormdb"
	"github.com/Reton2/Curricle/pkg/database/yamlfs"
	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/service"
	"github.com/Reton2/Curricle/pkg/service/checkpoint"
	"github.com/Reton2/Curricle/pkg/service/curriculum"
	"github.com/Reton2/Curricle/pkg/service/health"
	"github.com/Reton2/Curricle/pkg/service/progress"
	"github.com/Reton2/Curricle/pkg/service/session"
	"github.com/Reton2/Curricle/pkg/service/stats"
	"github.com/Reton2/Curricle/pkg/service/stopwatch"
)

// cliContext holds shared global flags across all Cobra subcommands.
type cliContext struct {
	configPath string
	curriculum string
	dbDSN      string
	refresh    bool
	jsonOutput bool
}

func (c *cliContext) loadBaseConfig() (cfg.Config, error) {
	baseCfg, err := cfg.Load(c.configPath, os.Getenv)
	if err != nil {
		return cfg.Config{}, err
	}
	if c.curriculum != "" {
		baseCfg.Curriculum.Dir = c.curriculum
		baseCfg.Curriculum.URL = ""
	}
	if c.dbDSN != "" {
		baseCfg.Database.DSN = c.dbDSN
	}
	return baseCfg, nil
}

func (c *cliContext) openCurriculumRepo(ctx context.Context, baseCfg cfg.Config) (domain.CurriculumRepository, error) {
	if strings.TrimSpace(baseCfg.Curriculum.URL) != "" {
		return yamlfs.OpenRemote(ctx, yamlfs.FetchOptions{
			URL:       baseCfg.Curriculum.URL,
			Token:     baseCfg.Curriculum.Token,
			RemoteDir: baseCfg.Curriculum.RemoteDir,
			Refresh:   c.refresh,
		})
	}
	return yamlfs.Open(baseCfg.Curriculum.EffectiveBaseDir())
}

func (c *cliContext) openServices() (service.Services, cfg.Config, func() error, error) {
	baseCfg, err := c.loadBaseConfig()
	if err != nil {
		return service.Services{}, cfg.Config{}, nil, err
	}
	currRepo, err := c.openCurriculumRepo(context.Background(), baseCfg)
	if err != nil {
		return service.Services{}, cfg.Config{}, nil, fmt.Errorf("load curriculum: %w", err)
	}
	db, err := gormdb.OpenSQLite(baseCfg.Database.DSN)
	if err != nil {
		return service.Services{}, cfg.Config{}, nil, fmt.Errorf("open database: %w", err)
	}
	currSvc := curriculum.New(currRepo)
	progSvc := progress.New(currRepo, gormdb.NewProgressRepository(db))
	sessSvc := session.New(currRepo, gormdb.NewSessionRepository(db))
	swSvc := stopwatch.New(currRepo, gormdb.NewStopwatchRepository(db))

	svcs := service.Services{
		Health:     health.New(currRepo, gormdb.NewHealthRepository(db)),
		Curriculum: currSvc,
		Progress:   progSvc,
		Session:    sessSvc,
		Stopwatch:  swSvc,
		Checkpoint: checkpoint.New(currRepo, gormdb.NewCheckpointRepository(db)),
		Stats:      stats.New(currSvc, progSvc, sessSvc, swSvc),
	}
	return svcs, baseCfg, db.Close, nil
}

func printJSON(v any) error {
	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")
	return enc.Encode(v)
}

// newRootCmd constructs the root Curricle Cobra command and registers all domain subcommands.
func newRootCmd() *cobra.Command {
	ctx := &cliContext{}

	root := &cobra.Command{
		Use:           "curricle",
		Short:         "Curricle — Curriculum as code CLI and REST API server",
		Long:          "Curricle manages YAML-defined study curricula, tracks lesson mastery, study sessions, stopwatches, checkpoints, and serves the REST API.",
		SilenceUsage:  true,
		SilenceErrors: true,
	}

	root.PersistentFlags().StringVar(&ctx.configPath, "config", os.Getenv("CURRICLE_CONFIG"), "Path to optional YAML config file")
	root.PersistentFlags().StringVar(&ctx.curriculum, "curriculum", "", "Override curriculum directory path")
	root.PersistentFlags().StringVar(&ctx.dbDSN, "db", "", "Override SQLite database path or file: URL")
	root.PersistentFlags().BoolVar(&ctx.refresh, "refresh", false, "Force re-download when CURRICULUM_URL is set")
	root.PersistentFlags().BoolVar(&ctx.jsonOutput, "json", false, "Emit machine-readable JSON output")

	root.AddCommand(
		newServeCmd(ctx),
		newValidateCmd(ctx),
		newCurriculumCmd(ctx),
		newProgressCmd(ctx),
		newSessionCmd(ctx),
		newStopwatchCmd(ctx),
		newCheckpointCmd(ctx),
		newStatsCmd(ctx),
	)

	return root
}
