# BowlMix Backend

API-only Flask backend for BowlMix. The backend owns authentication, persistence, ingredient personalization, deterministic bowl generation, and saved bowl snapshots. It does not serve the React frontend.

The backend app is available at [https://bowlmix-app.onrender.com/](https://bowlmix-app.onrender.com/).

The backend runs on Render's free tier, so its first request may take 30–60 seconds.

Current route coverage includes public demo generation, auth, categories, authenticated ingredient management, authenticated bowl build/generate, authenticated AI pairing suggestions, and authenticated saved bowl list/create/update.

## Features

- Flask app factory, config, CORS, SQLAlchemy, migrations, JWT setup, and Flask-Admin wiring.
- PostgreSQL models and migrations for users, categories, ingredients, user ingredient availability, saved bowls, and saved bowl ingredient snapshots.
- Seed command for the fixed ingredient categories and default ingredients.
- Auth/account service for registration, login validation, password hashing, profile updates, password changes, active-user lookup, and user soft deletion.
- Deterministic Build Mode and Generate Mode services with shared bowl composition validation and rule-based naming.
- Public demo generation using active default ingredients.
- Ingredient management service for My Ingredients, selector options, custom ingredient create/update, and custom ingredient soft deletion.
- Availability service for user-specific `UserIngredient.is_available` updates.
- Saved bowl service and snapshot service for saving bowls with stable ingredient/category visual snapshots plus server-side save validation.
- Backend-only AI provider routing for Gemini, LM Studio, and mock fallback behavior.
- Build Mode pairing suggestions with active/available ingredient validation, AI response validation, and randomized fallback suggestions.
- OpenAPI spec serving plus Swagger UI docs for local API exploration at `/openapi.yaml` and `/api/docs/`.
- Cross-endpoint rate limiting with a 200/hour global default and stricter limits for auth, AI, generation, and write routes.


## Requirements

- Python 3.13 (the expected version is documented in `.python-version`)
- Pipenv (the backend package and virtual-environment tool; dependencies are locked in `Pipfile.lock`)
- PostgreSQL
- `pyenv` is optional but recommended for installing and switching to the project Python version.

If you use `pyenv`, run these commands from `backend/`:

```bash
pyenv install 3.13.0  # Run this only if the version is not installed yet.
pyenv local            # Uses the version in .python-version for this project.
```

If you do not use `pyenv`, manually install the Python version specified in `.python-version`.

## Environment Variables

- `FLASK_APP`: Flask entry point
- `FLASK_ENV`: environment label
- `ENABLE_ADMIN`: set to a truthy value like `1` or `true` to expose Flask-Admin only when `FLASK_ENV=development`
- `ENABLE_SWAGGER_TRY_OUT`: set to a truthy value like `1` or `true` to enable Swagger UI `Try it out`; defaults to enabled in development and disabled otherwise
- `FLASK_SECRET_KEY`: app secret used by Flask through `Config.SECRET_KEY`
- `JWT_SECRET_KEY`: JWT signing key
- `DATABASE_URL`: PostgreSQL SQLAlchemy connection string
- `CORS_ORIGINS`: comma-separated allowed frontend origins
- `RATELIMIT_STORAGE_URI`: rate-limit storage backend, using `memory://` for the MVP
- `RATELIMIT_APPLICATION`: global rate limit, defaulting to `200 per hour`
- `AI_PROVIDER`: `gemini`, `local`, or `mock`; see [AI Provider Configuration](../docs/architecture.md#ai-provider-configuration) for details
- `AI_TIMEOUT_SECONDS`: provider request timeout in seconds
- `GEMINI_API_KEY`: Gemini server-side API key
- `GEMINI_MODEL`: Gemini model identifier
- `LOCAL_AI_BASE_URL`: LM Studio server base URL
- `LOCAL_AI_MODEL`: LM Studio model identifier

Secret key mapping:

```txt
FLASK_SECRET_KEY -> Config.SECRET_KEY -> Flask SECRET_KEY
```

## Setup

Run commands from `backend/`.

1. Install dependencies:

```bash
pipenv install
```

2. Create `.env` from the project environment example and set local values:

```env
FLASK_APP=run.py
FLASK_ENV=development
ENABLE_ADMIN=true
ENABLE_SWAGGER_TRY_OUT=true
FLASK_SECRET_KEY=your-flask-secret-key
JWT_SECRET_KEY=change-me-too
DATABASE_URL=postgresql://username:password@localhost:5432/bowlmix
CORS_ORIGINS=http://localhost:5173
RATELIMIT_STORAGE_URI=memory://
RATELIMIT_APPLICATION=200 per hour
AI_PROVIDER=mock
AI_TIMEOUT_SECONDS=5
GEMINI_API_KEY=
GEMINI_MODEL=
LOCAL_AI_BASE_URL=http://localhost:1234
LOCAL_AI_MODEL=
```

3. Create the local PostgreSQL database named in `DATABASE_URL`.

4. Apply migrations:

```bash
pipenv run upgrade
```

5. Seed default categories and ingredients:

```bash
pipenv run command seed-phase-2
```

6. Start the backend:

```bash
pipenv run start
```

The default local API URL is `http://localhost:5000`.

## Run with Docker

Use the [project Docker guide](../README.md#docker) to start the backend with the frontend and PostgreSQL. Compose connects the backend to the `db` service and serves the API at `http://localhost:5000`.

For a production-style WSGI launch on Linux, use Gunicorn with the Flask app exposed by `run.py`:

```bash
pipenv run gunicorn run:app
```

`pipenv run start` runs the built-in Flask development server. Gunicorn is intended for Unix-like environments and will not run on native Windows because it depends on Unix-only modules.

## API Docs

Once the backend is running locally:

- OpenAPI spec: `http://localhost:5000/openapi.yaml`
- Swagger UI: `http://localhost:5000/api/docs/`

Swagger UI `Try it out` is enabled when `ENABLE_SWAGGER_TRY_OUT=true`. If the variable is unset, it defaults to enabled for `FLASK_ENV=development` and disabled otherwise.

Referenced OpenAPI assets are served from `backend/docs/openapi/`.

## AI Features

- Playful bowl naming runs inside bowl-generation flows.
- Optional Build Mode pairing suggestions use the configured provider with validated randomized fallback results. Provider configuration supports Gemini's external API, LM Studio's local OpenAI-compatible server, or mock fallback behavior.

## Common Commands

Run from `backend/`.

```bash
pipenv run start
pipenv run gunicorn run:app
pipenv run command shell
pipenv run migrate -m "Describe model change"
pipenv run upgrade
pipenv run downgrade
pipenv run command seed-phase-2
```

## How To Check

OpenAPI docs:

```bash
curl http://localhost:5000/openapi.yaml
```

Swagger UI:

Open `http://localhost:5000/api/docs/` in a browser.

Compile backend Python files:

```bash
pipenv run python -m compileall app
```

Quick service smoke check from Flask shell:

```bash
pipenv run command shell
```

```python
from app.services.public_demo_service import generate_public_demo_bowls

generate_public_demo_bowls()
```

## Testing

Run the automated tests from `backend/`.

```bash
pipenv run python -m unittest discover -s tests -v
```

The tests use an isolated in-memory database and cover account deactivation, authentication, profile updates, ingredient management, generation constraints, pairing fallback, and saved bowl snapshots.

- Postman happy-flow verification passed successfully on August 3, 2026.
- Postman edge-case verification passed successfully for the documented scenarios on August 3, 2026.
- Rate-limit verification confirmed global and endpoint-specific `429` responses for anonymous and authenticated requests.
- Consolidated Postman summary:
  - [backend/docs/testing/postman-summary.md](./docs/testing/postman-summary.md)
- Additional smoke tests and ad hoc manual checks were also performed during development and are called out in the consolidated summary, but are not exhaustively itemized there.

## Service Map

- `auth_service.py`: account creation, login validation, profile/password updates, user soft delete, user serialization.
- `ingredient_service.py`: full ingredient serialization, My Ingredients data, selector data, custom ingredient CRUD.
- `availability_service.py`: user-specific availability toggles only.
- `build_mode_service.py`: validates and finalizes one user-built bowl.
- `generate_mode_service.py`: generates three deterministic bowl suggestions with locks and exclusions.
- `bowl_validation_service.py`: shared category limits and generation validation.
- `bowl_name_service.py`: rule-based bowl names and per-batch unique naming.
- `pairing_suggestions_service.py`: Build Mode pairing context, AI response validation, and randomized fallback suggestions.
- `ai_provider_router.py` and `ai_providers/`: provider selection plus Gemini and LM Studio HTTP integrations.
- `public_demo_service.py`: simplified public Generate Mode flow.
- `category_service.py`: shared category metadata and approved visual patterns for frontend rendering.
- `saved_bowl_service.py`: saved bowl create/list/detail/rename/soft-delete lifecycle.
- `snapshot_service.py`: saved bowl ingredient snapshot creation and serialization.

## Database Notes

- Saved bowl ingredients are snapshots. When a bowl is saved, the backend copies ingredient and category display metadata into `saved_bowl_ingredients` so saved bowls remain stable even if source data changes later.
- Saved bowl create requests are validated server-side before snapshot creation. Submitted ingredient IDs must belong to valid available ingredients for the current user and must satisfy the shared category min/max rules.
- Default ingredients are stored once in `ingredients` and are treated as available for every user unless a user-specific override exists. `user_ingredients` stores only per-user availability overrides and custom-ingredient availability.

## Shared Demo Account

The shared account's profile, password and deactivation are protected by the backend. Visitors can still manage its ingredients and saved bowls.

The `Reset Demo Account` GitHub Actions workflow runs Mondays at 06:00 UTC and can also be started manually. It uses the `SUPABASE_DATABASE_URL` repository secret. The reset removes the demo account's saved bowls and availability overrides, deactivates other custom ingredients, and restores three available custom ingredients per category. It then generates and saves three bowls using the same services as Generate Mode, with mock naming to avoid external AI calls. Edit `backend/scripts/reset_demo_account.sql` to change the ingredient selection. The SQL checks the expected account identity before making changes.

Deploy the backend protection and merge the workflow into the default branch for the scheduled reset to take effect.

## Supabase Keep-Alive

Supabase Free Tier projects may pause after inactivity. The GitHub Actions workflow keeps the production database active by inserting a timestamped row into the dedicated `keep_alive_logs` table. This runs directly against Supabase, so it does not wake the Render backend, create fake users, or pollute BowlMix product tables.

`keep_alive_logs` is maintenance metadata created manually in Supabase with raw SQL. It is intentionally outside the Flask-SQLAlchemy models and Alembic migrations. The workflow connects with the GitHub repository secret `SUPABASE_DATABASE_URL`; never commit this secret or any database credentials. It runs on schedule and can also be started manually from GitHub Actions.

## Admin

Flask-Admin is available for local model inspection once the app is running. Registered models include users, ingredient categories, ingredients, user ingredient availability records, saved bowls, and saved bowl ingredient snapshots.
