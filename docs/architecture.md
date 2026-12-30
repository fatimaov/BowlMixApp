# BowlMix architecture

BowlMix has a React, TypeScript, and Vite frontend, a Flask REST API, and a PostgreSQL database. The frontend calls the API through Fetch. The backend owns data access, authorization, generation, and AI provider calls.

## Frontend

- [React Router](../frontend/src/router/router.tsx) defines the public pages and gates the `/app` pages with `ProtectedRoute`.
- Pages sit under `frontend/src/pages/`. Reusable UI and generator workflows sit under `frontend/src/components/`. Bootstrap provides base styles and layout utilities. CSS Modules scope component styles, and [variables.css](../frontend/src/styles/variables.css) defines shared design tokens.
- UI and workflow state normally lives close to the consuming components. Auth, categories, and user ingredients use shared Context and reducers.
- Domain service modules call the shared [API client](../frontend/src/services/apiClient.ts), which handles the API base URL, JSON, bearer headers, and application response envelopes.

## Backend and API

- The [Flask app factory](../backend/app/__init__.py) loads configuration, initializes extensions, and registers blueprints. Routes handle HTTP concerns, services contain business logic, and SQLAlchemy models define persistence.
- API blueprints cover auth, categories, ingredients, bowls, saved bowls, pairing suggestions, and the public demo. See the [OpenAPI entry point](../backend/docs/openapi/openapi.yaml) and the [backend README](../backend/README.md#api-docs) for endpoint details.
- Application responses generally use `{success: true, data: ...}` or `{success: false, error: {code, message}}`. The [HTTP helpers](../backend/app/utils/http.py) handle JSON body validation and common errors. Flask-Limiter applies endpoint-specific limits and keys requests by user where available, or by IP.
- Passwords are hashed on the server. The frontend stores the JWT access token in local storage and sends it in the bearer header. The backend loads the active account for protected requests and rejects identities for missing or deactivated users.

## Data and generation

- Shared default ingredients and user-owned custom ingredients use the same `Ingredient` model. `UserIngredient` records per-user availability. The backend resolves both ownership and active status before accepting an ingredient into a user's generation pool.
- Build and Generate have separate service entry points with shared [bowl validation](../backend/app/services/bowl_validation_service.py). Build validates and returns the selected ingredients. Generate validates locks, exclusions, and category limits, then samples eligible ingredients for three results. The public demo uses Generate with active default ingredients and no locks or exclusions.
- Generation returns temporary results. Saving explicitly writes a `SavedBowl` and `SavedBowlIngredient` snapshot rows containing ingredient and category names and visual metadata. The frontend builds bowl fingerprints from category and pattern keys, including snapshot keys when rendering saved bowls.
- Schema changes are tracked under [backend/migrations](../backend/migrations/versions/). Setup, seeding, and migration commands are documented in the [backend README](../backend/README.md#common-commands).

## AI Provider Configuration

The [provider router](../backend/app/services/ai_provider_router.py) selects `gemini`, `local` (LM Studio), or `mock` through `AI_PROVIDER`. Provider settings and credentials are configured on the backend. See the [backend environment variables](../backend/README.md#environment-variables) for the full list.

Bowl naming runs within generation and falls back to local names. The pairing suggestions endpoint checks provider output against eligible active ingredients and uses fallback suggestions when needed. Generate Mode's ingredient sampling runs independently of the provider.

## Running and verifying

- [Docker Compose](../compose.yaml) defines the local frontend, backend, and PostgreSQL services. The [root README](../README.md#docker) has setup steps.
- The documented production deployment uses Vercel for the frontend, Render for the API, and Supabase for PostgreSQL. [GitHub Actions](../.github/workflows/) reset the shared demo account and maintain the Supabase keep-alive records.
- Backend unittest coverage includes generation, saved snapshots, ingredient management, AI fallback, and account behavior. The frontend README lists type-check, lint, build, and browser smoke checks. See [backend testing](../backend/README.md#testing) and [frontend checks](../frontend/README.md#how-to-check).
