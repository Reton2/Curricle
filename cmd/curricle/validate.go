package main

import (
	"fmt"
	"path/filepath"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/database/yamlfs"
)

// newValidateCmd builds the "curricle validate [dir]" command for schema and integrity checks.
func newValidateCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "validate [dir]",
		Short: "Validate a YAML curriculum directory",
		Long:  "Validates program.yaml and courses/*.yaml against schema rules, hour totals, resource references, and prerequisite DAG cycles.",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(_ *cobra.Command, args []string) error {
			baseCfg, err := cli.loadBaseConfig()
			if err != nil {
				return err
			}
			dir := baseCfg.Curriculum.EffectiveBaseDir()
			if len(args) == 1 {
				dir = args[0]
			}
			absDir, err := filepath.Abs(yamlfs.ResolveActiveDir(dir))
			if err != nil {
				return err
			}

			repo, err := yamlfs.Open(absDir)
			if err != nil {
				return err
			}

			courses := repo.Courses()
			totalLessons := 0
			for _, c := range courses {
				for _, w := range c.Weeks {
					totalLessons += len(w.Lessons)
				}
			}

			prog := repo.Program()
			if cli.jsonOutput {
				return printJSON(map[string]any{
					"ok":        true,
					"programId": prog.ID,
					"title":     prog.Title,
					"version":   prog.Version,
					"courses":   len(courses),
					"lessons":   totalLessons,
					"resources": len(repo.IndexedResources()),
				})
			}

			fmt.Printf("OK: %s (%s v%s) — %d courses, %d lessons, %d resources\n",
				prog.Title, prog.ID, prog.Version, len(courses), totalLessons, len(repo.IndexedResources()),
			)
			return nil
		},
	}
}
