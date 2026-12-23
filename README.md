<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/logo.png" />
    <img src="docs/logo.png" alt="Curricle logo" width="120" />
  </picture>
</p>

<h1 align="center">Curricle</h1>

<p align="center">Curriculum as code. A self-hosted study tracker driven by YAML files.</p>

Write your syllabus in YAML — courses, weeks, lessons, readings, exercises, and checkpoints — mount the directory into Docker, and get a web UI to track lesson status, mastery confidence, checkpoint attempts, and study hours.

![Curricle Dashboard](docs/dash.png)

## What it does

- Reads a `program.yaml` manifest and `courses/*.yaml` files from a mounted folder (no web admin, no database seeding).
- Tracks per-lesson status (`todo`, `in_progress`, `done`, `review`), 1–5 confidence ratings, persistent per-lesson stopwatches, and checkpoint reflections.
- Logs study sessions with a 4-week habit chart, date-range filtering, and inline edit/delete.
- Organizes courses into active plans, `Ongoing`, `Completed`, and `Needs Review` views with prerequisite status badges.
- Indexes all referenced books, papers, open courses, and videos into a searchable `/library` filtered by course or resource type.
- Renders inline (`$...$`) and block (`$$...$$`) LaTeX via KaTeX.
- Validates schemas, hour totals, resource references, and prerequisite DAG cycles via CLI before you deploy.
- Includes light/dark mode and a print stylesheet for weekly checklists.

## Quickstart

Requires [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/Reton2/Curricle.git
cd Curricle
cp .env.example .env
docker compose up --build
```

Or run the prebuilt multi-arch image directly from GitHub Container Registry:

```bash
docker run -d \
  --name curricle \
  -p 4321:4321 \
  -v curricle_data:/data/db \
  -v /path/to/my-curriculum:/data/curriculum:ro \
  ghcr.io/reton2/curricle:latest
```

Open `http://localhost:4321`. It ships with a sample 3-course curriculum and stores progress in a SQLite file inside the `curricle_data` Docker volume.

## Using your own curriculum

Put a `program.yaml` and a `courses/` directory anywhere on your machine:

```text
my-curriculum/
├── program.yaml
└── courses/
    ├── math-101.yaml
    └── prob-201.yaml
```

Check [`examples/sample-curriculum/`](examples/sample-curriculum/) for a full working example (including `lessons`, `estimated_hours`, prerequisites, and KaTeX).

Validate your YAML before mounting it:

```bash
make validate DIR=/path/to/my-curriculum
```

Point `CURRICULUM_PATH` in `.env` at your folder and restart:

```bash
CURRICULUM_PATH=/path/to/my-curriculum
docker compose up -d
```

Alternatively, load a curriculum from a pinned GitHub Release archive (`.zip`, `.tar.gz`, or `.tgz`) at startup instead of mounting a local folder. It extracts into a separate container-managed directory (`/data/remote-curriculum/<package-name>`) and never modifies any mounted volume:

```bash
docker run -d \
  --name curricle \
  -p 4321:4321 \
  -v curricle_data:/data/db \
  -e CURRICULUM_URL=https://github.com/Reton2/self-study/releases/download/maths-nesy-v1.0.0/maths-nesy-v1.0.0.zip \
  ghcr.io/reton2/curricle:latest
```

Set `CURRICULUM_TOKEN` if the release requires Bearer authentication (e.g. a private repo). When `CURRICULUM_URL` is set, it takes precedence over `CURRICULUM_PATH` while leaving the read-only mount untouched.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PUID` | `1000` | User ID the container process runs as (Docker only; matches the old `node` image UID) |
| `PGID` | `1000` | Group ID the container process runs as (Docker only; matches the old `node` image GID) |
| `TZ` | `UTC` | Timezone for container logs and date/time handling (e.g. `Europe/London`, `America/New_York`) |
| `DATABASE_URL` | `file:/data/db/curricle.db` | SQLite / libSQL file URL (`file:./data/curricle.db` outside Docker) |
| `CURRICULUM_PATH` | `./examples/sample-curriculum` | Host directory mounted read-only to `/data/curriculum` |
| `CURRICULUM_DIR` | `./examples/sample-curriculum` | Local/mounted curriculum directory read by the app process |
| `CURRICULUM_REMOTE_DIR` | `./data/remote-curriculum` | Container-managed directory for `CURRICULUM_URL` archives (`/data/remote-curriculum` in Docker) |
| `CURRICULUM_URL` | *(unset)* | Optional `.zip`, `.tar.gz`, or `.tgz` URL fetched into `CURRICULUM_REMOTE_DIR/<package-name>` at startup (takes precedence over `CURRICULUM_DIR`) |
| `CURRICULUM_TOKEN` | *(unset)* | Optional Bearer token sent when fetching `CURRICULUM_URL` |
| `APP_BIND` | `127.0.0.1` | Host interface bound by Docker Compose (set `0.0.0.0` to expose on LAN) |
| `APP_PORT` | `4321` | Host port exposed by Docker Compose |
| `APP_HOST` | *(unset)* | Optional hostname to enforce via `Host` and CSRF `Origin` checks behind a reverse proxy |

## API & TypeScript Client

- Interactive OpenAPI / Swagger UI is served at `/swagger/index.html` (spec JSON at `/swagger/doc.json`, source in `rest/docs/swagger.json`).
- On every release, GitHub Actions generates a fresh Angular/TypeScript client from `rest/docs/swagger.json` using `ng-openapi-gen` and publishes it to GitHub Packages as **`@reton2/curricle-api`**.

## Local development

Requires **Go 1.27.5+** and **Node.js 24+** (see [`web/.nvmrc`](web/.nvmrc)). Common tasks are wrapped in the root [`Makefile`](Makefile):

```bash
make web-install   # install Angular dependencies (npm ci)
make run           # start Go API server
make web-start     # start Angular dev server (proxies /api and /swagger)
```

| Target | Description |
| --- | --- |
| `make build` / `make build-all` | Build the Go binary (or cross-compile for Linux, macOS, and Windows) |
| `make run` | Start the REST API server (and serve built SPA if `STATIC_DIR` is set) |
| `make validate DIR=<path>` | Validate a YAML curriculum directory |
| `make test` | Run Go test suite |
| `make lint` | Run Go linter (`golangci-lint run`) |
| `make mocks` | Regenerate Go mocks (`mockery`) |
| `make swagger` | Regenerate OpenAPI 3.1 docs (`rest/docs`) |
| `make api-gen` | Regenerate the Angular API client (`web/src/app/core/api/generated`) |
| `make web-format` | Check frontend formatting with Prettier |
| `make web-lint` | Lint Angular TypeScript and templates with ESLint |
| `make web-typecheck` | Typecheck the frontend (`tsc --noEmit`) |
| `make web-test` | Run Vitest unit tests |
| `make web-build` | Build production frontend into `web/dist/curricle-web` |
| `make web-check` | Run all frontend checks (`web-format`, `web-lint`, `web-typecheck`, `web-test`, `web-build`) |
| `make pre-commit` | Run `lint`, `test`, and `web-check` |
| `make clean` | Remove build artifacts (`bin/`, `web/dist`, `web/.angular`) |

## License

[MIT](LICENSE)
