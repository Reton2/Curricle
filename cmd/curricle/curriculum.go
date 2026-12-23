package main

import (
	"context"
	"fmt"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/service/curriculum"
)

func (c *cliContext) openCurriculumService() (domain.CurriculumService, error) {
	baseCfg, err := c.loadBaseConfig()
	if err != nil {
		return nil, err
	}
	repo, err := c.openCurriculumRepo(context.Background(), baseCfg)
	if err != nil {
		return nil, err
	}
	return curriculum.New(repo), nil
}

// newCurriculumCmd builds the "curricle curriculum" command group for inspecting program, courses, and resources.
func newCurriculumCmd(cli *cliContext) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "curriculum",
		Short: "Inspect loaded program, courses, and resources",
		Long:  "Read-only commands for inspecting the configured YAML curriculum without opening the tracking database.",
	}
	cmd.AddCommand(
		newCurriculumInfoCmd(cli),
		newCurriculumCoursesCmd(cli),
		newCurriculumResourcesCmd(cli),
	)
	return cmd
}

func newCurriculumInfoCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "info",
		Short: "Show program metadata",
		RunE: func(_ *cobra.Command, _ []string) error {
			svc, err := cli.openCurriculumService()
			if err != nil {
				return err
			}
			prog := svc.Program()
			if cli.jsonOutput {
				return printJSON(prog)
			}
			fmt.Printf("%s (%s v%s)\nUpdated: %s | Weekly Target: %.1fh\n%s\n",
				prog.Title, prog.ID, prog.Version, prog.Updated, prog.WeeklyHourTarget, prog.Description)
			return nil
		},
	}
}

func newCurriculumCoursesCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "courses",
		Short: "List all courses in dependency order",
		RunE: func(_ *cobra.Command, _ []string) error {
			svc, err := cli.openCurriculumService()
			if err != nil {
				return err
			}
			courses := svc.Courses()
			if cli.jsonOutput {
				return printJSON(courses)
			}
			for _, c := range courses {
				fmt.Printf("%-12s %-28s %2dw / %5.1fh  [%s | %s]\n",
					c.ID, c.Slug, c.DurationWeeks, c.TotalHours, c.Track, c.Level)
			}
			return nil
		},
	}
}

func newCurriculumResourcesCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "resources",
		Short: "List indexed library resources",
		RunE: func(_ *cobra.Command, _ []string) error {
			svc, err := cli.openCurriculumService()
			if err != nil {
				return err
			}
			resources := svc.Resources()
			if cli.jsonOutput {
				return printJSON(resources)
			}
			for _, r := range resources {
				fmt.Printf("[p%d] %-24s %-12s %s (used by %d courses)\n",
					r.Priority, r.ID, r.Resource.Kind, r.Resource.Title, len(r.UsedBy))
			}
			return nil
		},
	}
}
