# Aplikacija za alpiniste

> Razvijamo specializirano spletno aplikacijo za alpiniste in gornike, ki omogoča iskanje gorskih vrhov, pregled tehničnih opisov alpinističnih smeri, podatkov o oceni težavnosti (npr. UIAA), dolžini in karakteristiki vzponov, pregled fotografij sten ter načrtovanje resnejših gorskih tur. Aplikacija je namenjena zahtevnim vzponom, zimskemu in letnemu alpinizmu ter se osredotoča na strukturirane podatke o stenah, smereh in varnostnih napotkih, zato ne vključuje klasičnih sprehajalnih poti ali GPS sledenja.

## Authors

| Name | GitHub | Main responsibilities |
|------|--------|-----------------------|
| Nik Rogelj | @NikRogelj | Frontend |
| Erazem Kržišnik | @ErazemKrzisnik | Backend |

<!-- Lab repository: one row. Project repository: both team members. -->

## Live system

| Part | URL |
|------|-----|
| Web app | … |
| API (+ docs) | … |
| Health check | … |
| Mobile app | build instructions below / APK in Releases |

## Architecture

See [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    Web[Web app] --> API
    Mobile[Mobile app] --> API
    Agent[AI agent] --> API
    API --> DB[(Database)]
    API --> LLM[LLM provider]
```

## Stack

| Part | Technology |
|------|------------|
| Backend | … |
| Web front end | … |
| Database | … |
| Mobile | … |
| Cloud | … |
| LLM provider | … |

Reasons: see [docs/decisions/](docs/decisions/).

## Running locally

### Prerequisites
- …

### Configuration (secrets)
Describe which environment variables / user secrets are needed and how to set them.
**Never commit real secrets.**


### Start
```bash
docker compose up
```
This builds the backend image and starts it together with a Postgres database
(`db` service), applies all Alembic migrations automatically on startup, and
serves the API at http://localhost:8000. Works on a fresh clone with no `.env`
required (sensible dev defaults are built in); copy `.env.example` to `.env`
first if you want to override them (e.g. a real `SECRET_KEY`).

### Database schema (migrations)
The schema is managed with [Alembic](https://alembic.sqlalchemy.org/) migrations (`alembic/versions/`), not by running `database/database_script.sql` by hand — that file is kept only as a historical reference for the original design and is no longer the source of truth.

```bash
# 1. create an empty database (name/credentials from DATABASE_URL in .env), e.g.:
createdb projekt_center_db
# 2. apply all migrations:
alembic upgrade head
```

To add a new migration after changing `src/models.py`:
```bash
alembic revision --autogenerate -m "describe the change"
```
Always read the generated `upgrade()`/`downgrade()` before committing — autogenerate does not emit a `DROP TYPE` for PostgreSQL `Enum` columns, so a migration that drops an enum-backed table needs an explicit `sa.Enum(name=...).drop(op.get_bind(), checkfirst=True)` in `downgrade()` (see `alembic/versions/5337686b466e_initial_schema.py` for an example), otherwise re-running `upgrade head` after a `downgrade` fails with "type already exists".

### Dev seed data
With `ENV=dev`, `/dev/seed/all` fills the database with test data (mountains, routes, route gear, route images, route descriptions, mountain huts and a few sample reservations). `/dev/seed/huts` adds only the huts and sample reservations, without overwriting existing mountains and routes. `/dev/seed/gear` adds invented technical gear only to seed routes that have none. Note that `/dev/seed/all` resets mountain and route images to placeholders. The generated image files and description pages aren't committed — generate them once (or after cloning) with:
```bash
python -m scripts.generate_dev_route_images
python -m scripts.generate_dev_route_descriptions
python -m scripts.generate_dev_mountain_images
```

### Tests
```bash
# e.g. dotnet test / npm test / pytest
```

### Mobile app
React Native (Expo) app in [`mobile/`](mobile/). How to run it, point it to a local or production API
and build an APK: see [mobile/README.md](mobile/README.md).

## Documentation

| Document | Content |
|----------|---------|
| [docs/proposal.md](docs/proposal.md) | Problem, users, user stories |
| [docs/data-model.md](docs/data-model.md) | ER diagram |
| [docs/architecture.md](docs/architecture.md) | Components and deployment |
| [docs/api/openapi.yaml](docs/api/openapi.yaml) | REST API contract |
| [docs/agent.md](docs/agent.md) | Agent tools and guardrails |
| [docs/decisions/](docs/decisions/) | Architecture decision records |
| [docs/ai-usage-log.md](docs/ai-usage-log.md) | How we used AI tools |
