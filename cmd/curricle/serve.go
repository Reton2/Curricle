package main

import (
	"context"
	"errors"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/logger"
	"github.com/Reton2/Curricle/rest"
)

type serveFlags struct {
	addr      string
	host      string
	cors      string
	staticDir string
}

// newServeCmd builds the "curricle serve" command that starts the Gin REST API server.
func newServeCmd(cli *cliContext) *cobra.Command {
	flags := &serveFlags{}
	cmd := &cobra.Command{
		Use:   "serve",
		Short: "Start the Curricle Gin REST API server",
		Long:  "Loads the configured YAML curriculum and SQLite database, then serves the /api/v1 REST endpoints with graceful shutdown.",
		RunE: func(_ *cobra.Command, _ []string) error {
			return runServe(cli, flags)
		},
	}
	cmd.Flags().StringVar(&flags.addr, "addr", "", "Override HTTP listen address (host:port)")
	cmd.Flags().StringVar(&flags.host, "host", "", "Override allowed Host for CSRF/Host checks")
	cmd.Flags().StringVar(&flags.cors, "cors-origin", "", "Override CORS origin (e.g. http://localhost:4200)")
	cmd.Flags().StringVar(&flags.staticDir, "static-dir", "", "Optional built Angular SPA directory to serve")
	return cmd
}

func runServe(cli *cliContext, flags *serveFlags) error {
	svcs, baseCfg, closeDB, err := cli.openServices()
	if err != nil {
		return err
	}
	defer func() { _ = closeDB() }()

	restCfg, err := loadRESTConfig(cli.configPath, flags)
	if err != nil {
		return err
	}

	log := logger.New(baseCfg.Log, os.Stdout)
	logger.ConfigureGlobal(log)

	httpServer := rest.NewServer(svcs, restCfg, log).HTTPServer()
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = httpServer.Shutdown(shutdownCtx)
	}()

	log.Info().
		Str("addr", httpServer.Addr).
		Str("program", svcs.Curriculum.Program().ID).
		Int("courses", len(svcs.Curriculum.Courses())).
		Msg("Curricle REST API listening")

	if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

func loadRESTConfig(configPath string, flags *serveFlags) (rest.Config, error) {
	restCfg, err := rest.LoadConfig(configPath, os.Getenv)
	if err != nil {
		return rest.Config{}, err
	}
	if flags.addr != "" {
		if host, port, ok := strings.Cut(flags.addr, ":"); ok {
			restCfg.Bind = host
			restCfg.Port = port
		}
	}
	if flags.host != "" {
		restCfg.AppHost = flags.host
	}
	if flags.cors != "" {
		restCfg.CORSOrigin = flags.cors
	}
	if flags.staticDir != "" {
		restCfg.StaticDir = flags.staticDir
	}
	return restCfg, nil
}
