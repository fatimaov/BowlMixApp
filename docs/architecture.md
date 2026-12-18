# BowlMix Architecture

## 1. Purpose

This document is the technical source of truth for BowlMix.

It defines:
- system boundaries
- implementation structure
- data model
- generation architecture
- AI integration architecture
- deployment architecture

For product behavior and UX intent, see `PRD.md`.

## 2. System Overview

BowlMix uses a decoupled full-stack architecture:
- React/Vite frontend
- Flask REST API backend
- PostgreSQL database

High-level responsibilities:
- frontend owns UI, client state, routing, and API consumption
- backend owns authentication, persistence, generation logic, AI orchestration, and validation
- database stores users, ingredients, availability state, and saved bowl snapshots

Default ingredients are shared records in `ingredients` and are defined in the [seed data](../backend/app/seed_data/ingredients.py). Per-user availability is modeled separately in `user_ingredients`, which stores overrides instead of copying every default ingredient for every user.

The frontend never talks directly to the database or external AI providers.

## 3. Stack Summary

### Frontend

- React
- Vite
- TypeScript
- React Router
- Context API + reducer for shared state
- native Fetch through centralized service modules
- Bootstrap + custom CSS
- optional Framer Motion for lightweight microinteractions

### Backend

- Python
- Flask
- Flask-JWT-Extended
- Flask-SQLAlchemy
- Flask-Migrate
- Flask-CORS
- Flask-Limiter for endpoint request limits
- Werkzeug password hashing helpers
- python-dotenv
- psycopg2

Backend environment variables: see the [backend README](../backend/README.md#environment-variables) for the detailed list.

Secret key mapping rule:
- `FLASK_SECRET_KEY` is the BowlMix environment variable
- Flask still uses the configuration key `SECRET_KEY` internally
- BowlMix maps `FLASK_SECRET_KEY -> Config.SECRET_KEY -> Flask SECRET_KEY`

Python version rule:
- use Python 3.13 for the backend
- set `backend/.python-version` to the exact installed pyenv patch version
- set `backend/Pipfile` `[requires].python_version` to `"3.13"`

### Data and AI

- PostgreSQL
- SQLAlchemy ORM
- backend-only LLM integration through a replaceable AI service layer
- free-tier provider such as Gemini for MVP

## 4. Project Structure

```txt
bowlmix/
├── backend/
│   ├── app/              # routes, models, services, config, and seed data
│   ├── docs/             # API and testing documentation
│   ├── migrations/
│   ├── README.md
│   └── run.py
├── docs/                 # product and architecture documentation
├── frontend/
│   ├── public/
│   ├── src/              # components, context, pages, services, and types
│   ├── package.json
│   └── vite.config.ts
├── public-docs/
├── README.md
└── LICENSE
```

### Styling Strategy

BowlMix uses Bootstrap plus CSS Modules. Components and pages use TypeScript (`.tsx`) with scoped `.module.css` files. Global CSS contains design tokens, resets, typography, and app-wide styles.

## 5. Frontend Architecture

### State Strategy

Use local state by default for:
- forms
- mode selection
- temporary result sets
- loading and error states
- UI toggles

Context + reducer manage shared auth, category, and user ingredient state.

### API Strategy

All frontend requests should go through centralized service modules using native Fetch.

Components should not duplicate:
- endpoint paths
- auth header handling
- response normalization
- business rules

See the [frontend README service map](../frontend/README.md#service-map) for the frontend service list and descriptions.

### Routing

See the [frontend README routes](../frontend/README.md#routes) for the route paths and descriptions.

Public routes:
- landing / demo
- login
- signup

Protected routes:
- bowl generator dashboard
- my ingredients
- saved bowls
- profile

JWT validation and route protection should be centralized.

## 6. Backend Architecture

### Responsibility Split

Routes should:
- validate input
- enforce auth
- call service functions
- return structured JSON

Services should:
- own reusable business logic
- own generation logic
- own AI prompt and response handling
- centralize persistence-related rules when reused across endpoints

Models should:
- represent data
- define relationships
- avoid generation and AI logic

### Authentication

- JWT-based auth for protected endpoints
- hashed passwords via Werkzeug helpers
- frontend stores token client-side and sends `Authorization: Bearer <token>`

Authenticated sessions should persist between visits until the user explicitly logs out or the JWT session expires.

MVP JWT sessions use a 30-day expiration window to support low-friction repeat usage.

### API Grouping

- `/api/auth`
- `/api/ingredients`
- `/api/categories`
- `/api/bowls`
- `/api/saved-bowls`
- `/api/ai`

See the [backend README service map](../backend/README.md#service-map) for the backend service list and descriptions.
See the [deployed backend API documentation](https://bowlmix-app.onrender.com/api/docs/).
See [Section 10: API Architecture](#10-api-architecture) for endpoint details.

### Request Rate Limiting

The backend applies centralized Flask-Limiter protection in the app factory.
It uses `RATELIMIT_STORAGE_URI=memory://` for the MVP, with a global default of
200 requests per hour and stricter per-endpoint limits for authentication,
generation, AI pairing, and write operations. Normal read endpoints use the
global default. Exceeded limits return a structured JSON `429 Too Many
Requests` response.

## 7. Data Model

### Core Entities

#### `User`

Stores account identity and ownership of personalized data.

Key fields:
- `id`
- `username`
- `email`
- `password_hash`
- `created_at`
- `is_active`
- `deleted_at`

#### `IngredientCategory`

Defines the fixed bowl composition categories.

Initial categories:
- bases
- proteins
- vegetables
- toppings
- crunch elements
- sauces
- extras

Key fields:
- `id`
- `name`
- `slug`
- `color_key`
- `shape_family`
- `sort_order`

Visual fields such as `color_key`, and `shape_family` are stable design keys, not CSS implementation details.

The database stores these keys so generated and saved bowls remain visually stable. The frontend maps these keys to actual HEX colors, CSS classes, z-indexes, module counts, placement zones, and rendering behavior.

#### `Ingredient`

Stores both default ingredients and user-created ingredients.

Key fields:
- `id`
- `name`
- `category_id`
- `visual_pattern`
- `is_default`
- `creator_user_id`
- `is_active`

Category rules:
- each ingredient belongs to exactly one category
- category assignment is required when creating an ingredient
- category assignment is immutable after creation
- users may edit custom ingredient names
- users may not move custom ingredients from one category to another

Visual fields such as `visual_pattern` is stable design key, not CSS implementation details.

`visual_pattern` rules:
- `visual_pattern` must be one of the approved reusable pattern keys in [`APPROVED_VISUAL_PATTERNS`](../backend/app/models/ingredient.py)
- category controls `shape_family`, not `visual_pattern` eligibility
- custom ingredients receive an automatically assigned random approved pattern at creation time
- recreating a previously soft-deleted custom ingredient with the same user/category/name should reuse the prior `visual_pattern`

The database stores these keys so generated and saved bowls remain visually stable. The frontend maps these keys to actual HEX colors, CSS classes, z-indexes, module counts, placement zones, and rendering behavior.

#### `UserIngredient`

Stores user-specific availability state.

Key fields:
- `id`
- `user_id`
- `ingredient_id`
- `is_available`

Terminology:
- `available` / `unavailable` = user-specific state
- `active` / `inactive` = system-level state

#### `SavedBowl`

Stores saved bowl records.

Key fields:
- `id`
- `user_id`
- `custom_name`
- `ai_generated_name`
- `created_at`
- `deleted_at`

#### `SavedBowlIngredient`

Stores saved bowl ingredient snapshots.

Key fields:
- `id`
- `saved_bowl_id`
- `ingredient_id`
- `category_id`
- `ingredient_name_snapshot`
- `category_name_snapshot`
- `category_slug_snapshot`
- `color_key_snapshot`
- `shape_family_snapshot`
- `visual_pattern_snapshot`
- `sort_order_snapshot`

Visual fields such as `color_key`, `shape_family`, and `visual_pattern` are stable design keys, not CSS implementation details.

The database stores these keys so generated and saved bowls remain visually stable. The frontend maps these keys to actual HEX colors, CSS classes, z-indexes, module counts, placement zones, and rendering behavior.

### Relationship Model

```txt
User
├── UserIngredient
│   └── Ingredient
│       └── IngredientCategory
│
└── SavedBowl
    └── SavedBowlIngredient
        ├── Ingredient
        └── IngredientCategory
```

- One `User` can have many `UserIngredient` records.
- One `Ingredient` belongs to one `IngredientCategory`.
- One `User` can have many `SavedBowl` records.
- Each `SavedBowlIngredient` is one ingredient entry in one `SavedBowl`; it references both the source `Ingredient` and its `IngredientCategory`.
- `SavedBowlIngredient` also stores ingredient and category display fields as snapshots, preserving what was saved if source data later changes.

### Ingredient Ownership Rules

- default ingredients are globally shared
- new users receive default ingredients as available
- default ingredients cannot be deleted by regular users
- custom ingredients belong only to their creator
- inactive ingredients are excluded from new generation and AI suggestion flows
- saved bowls preserve historical snapshots even if source ingredients later change
- each ingredient belongs to exactly one category
- custom ingredient category assignment cannot be changed after creation
- users may edit custom ingredient names
- duplicate ingredient names are not allowed within the same category for the same user
- the same ingredient name may exist in different categories
- custom ingredient visual patterns are assigned automatically and are not user-editable
- soft-deleted custom ingredients recreated with the same user/category/name should reactivate with the same `visual_pattern`

For custom ingredients, uniqueness should be enforced by the combination of user, category, and normalized ingredient name.

## 8. Generation Architecture

### Mode-Specific Generation Services

Build Mode and Generate Mode use separate service entry points with shared validation and naming helpers.

The backend generation services must remain:
- deterministic
- category-driven
- testable
- independent from AI output

Shared generation rules, category constraints, naming fallback behavior, and validation helpers should live in reusable service modules. Mode-specific services should own the behavior that is unique to that mode.

### Ingredient Pool Rules

For authenticated users, generation can only use ingredients that are:
- active in `Ingredient`
- available in `UserIngredient`

Fallback to defaults never bypasses user availability.

Unavailable ingredients may still appear in selectors and AI suggestions, but remain visually differentiated and cannot participate in generation unless re-enabled by the user.

Ingredient selectors should support lightweight availability toggling directly from the generation flow when possible.

If a required category has no currently available ingredients, the frontend should surface a recoverable empty state. If submission still occurs with no valid ingredients, the backend should return a clear validation response for the missing category.

### Composition Validation Rules

The backend generator must enforce lightweight bowl composition rules for both Build Mode and Generate Mode.

Valid bowl composition ranges:

| Category | Minimum | Maximum |
|---|---:|---:|
| bases | 1 | 1 |
| proteins | 1 | 2 |
| vegetables | 1 | 3 |
| toppings | 0 | 2 |
| crunch elements | 0 | 1 |
| sauces | 0 | 2 |
| extras | 0 | 1 |

Required categories:
- bases
- proteins
- vegetables

Optional categories:
- toppings
- crunch elements
- sauces
- extras

Validation rules:
- Build Mode rejects submissions that are below the minimum or above the maximum for any category.
- Generate Mode must generate results within these ranges.
- Locked ingredients in Generate Mode must still fit inside the maximum allowed count for their category.
- Generate Mode allows locked ingredients in a maximum of 3 categories.
- Locked categories are counted by category, not by number of locked ingredients.
- A category may contain locked ingredients up to that category's maximum composition limit.
- Excluded ingredients must not be selected as fallback options.
- If a required category has no valid active and available ingredients, the backend returns a clear validation or empty-state response.
- Optional categories may be omitted from a generated bowl when appropriate.

### Build Mode

Backend behavior:
- accept user-selected ingredients by category
- validate composition ranges
- return one finalized bowl object
- generate playful bowl name for generated result
- reject result-screen regeneration behavior

Frontend state behavior:
- Edit bowl returns the user to the Build Mode form with current selections preserved
- Start new bowl clears all Build Mode selections and returns to the initial empty Build Mode state

### Generate Mode

Backend behavior:
- produce three generated suggestions
- generate playful bowl names for all generated results
- support full and semi-generation
- apply locks
- validate that locks are applied to no more than 3 categories
- validate that locked ingredients do not exceed each category's maximum composition limit
- apply exclusions
- support result-screen regeneration from the last submitted constraints

Frontend state behavior:
- Regenerate bowls submits a regeneration request using the last submitted Generate Mode constraints
- Edit constraints returns the user to the Generate Mode form with current locks and exclusions preserved
- Start new generation clears all Generate Mode constraints and returns to the initial empty Generate Mode state

Public Demo uses a simplified Generate Mode flow without locks, exclusions, personalization, or authenticated persistence behavior.

### Constraint Rules

Generate Mode constraints include:
- locked ingredients must appear in every generated suggestion
- locked ingredients may be applied to a maximum of 3 categories
- locked categories are counted by category, not by number of locked ingredients
- each category may contain locked ingredients up to that category's maximum composition limit
- excluded ingredients must not appear
- generated results must avoid duplicates
- category composition must stay valid

### Result Persistence

Generated results are temporary response objects until explicitly saved.

Saved bowl persistence must snapshot:
- ingredient names
- category names
- visual pattern keys
- category color keys
- category shape families

This keeps saved bowls stable even if later ingredient records change.

## 9. AI Integration Architecture

### AI Scope

AI is a lightweight enhancement layer for:
- bowl naming
- Build Mode pairing suggestions

AI does not own core bowl generation.

Core bowl generation remains deterministic. AI failure must never block bowl generation, saving, or ingredient management.

### Backend-Only Boundary

The frontend sends requests to backend AI endpoints. The backend:
- builds prompts
- calls the provider
- validates responses
- formats safe output

The frontend must never:
- store AI keys
- call providers directly
- trust raw AI output

### Playful Bowl Name Generation

Name generation runs only after a valid bowl composition already exists. The AI service receives finalized bowl ingredients grouped by category and may receive mode context (`Build Mode` or `Generate Mode`).

Names must be playful and lightweight, not recipe-like or nutrition-focused. Authenticated users may edit generated names before saving; public demo names are not editable. AI naming must never modify the bowl composition.

If the provider fails, times out, returns invalid output, or exceeds quota, the backend returns fallback generated names from the [approved adjective and noun lists](../backend/app/services/bowl_name_service.py).

### Build Mode Pairing Suggestions

Build Mode pairing suggestions:
- are optional and target a specific ingredient category
- receive the target category, current Build Mode selections, the authenticated user's ingredient pool, and availability state
- return up to 3 suggestions per request
- limit requests to 3 per category per Build Mode session using React state in the Build Mode workflow; retain counts when returning to edit the same bowl and reset them for a new bowl. This frontend UX limit is separate from backend endpoint rate limiting.
- map only to existing active ingredients
- never auto-add ingredients to the bowl or auto-create ingredients
- prioritize available ingredients
- may include unavailable ingredients only when there are not enough available matches, and must mark them as unavailable

The provider is called only when there is useful pairing context: selected ingredients in at least one other category. Selected ingredients from the target category alone do not count. Without useful context, the backend returns randomized available ingredients from the target category without calling the provider.

If AI fails, times out, returns invalid output, or suggests ingredients that cannot be mapped, the backend falls back to randomized valid ingredients from the target category.

### AI Provider Configuration

Use `AI_PROVIDER` to switch between `gemini`, `local`, or `mock`. MVP provider HTTP calls use Python `requests` rather than provider SDKs. Provider-specific request and response mapping stays inside the AI service layer; the rest of the backend remains provider-agnostic.

- `gemini`: calls the external Gemini API.
- `local`: calls an LM Studio local OpenAI-compatible server.
- `mock`: makes no provider call; naming and pairing use built-in fallback logic, useful for development without AI credentials.

Relevant environment variables:
- `AI_PROVIDER`
- `AI_TIMEOUT_SECONDS`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `LOCAL_AI_BASE_URL`
- `LOCAL_AI_MODEL`

Provider credentials are server-side only and must never be exposed to the frontend.

### Failure Handling

If AI fails:
- bowl generation still works
- saving still works
- fallback names or pairing suggestions are returned when applicable
- AI errors must not block the core loop

## 10. API Architecture

### Core Endpoints

Public Demo:
- `POST /api/demo/bowls/generate`

Auth:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/me` (profile update or soft delete via `is_active` + `deleted_at` timestamp)

Build Mode:
-  `POST /api/bowls/build`

Generate Mode:
- `POST /api/bowls/generate`
- `POST /api/bowls/regenerate` 

Ingredients:
- `GET /api/ingredients`
- `POST /api/ingredients`
- `PATCH /api/ingredients/:id` (soft delete via `is_active` flag)
- `PATCH /api/ingredients/:id/availability`

`GET /api/ingredients` returns the current authenticated user's valid ingredient set, not the entire ingredient table.

Supported query params:
- `search`: optional ingredient name search string
- `category_id`: optional category filter for selector-style ingredient retrieval

Behavior:
- with no query params, returns the current user's ingredient management list
- with `search`, filters the current user's ingredient list by name
- with `category_id`, returns selector-ready ingredients for that category only
- with both `category_id` and `search`, returns selector-ready ingredients for that category filtered by name

Scoping rules:
- ingredients must be active
- ingredients must be either default ingredients or custom ingredients created by the current user
- unavailable ingredients may still appear in the response for management and selector flows, but remain marked as unavailable

Categories:
- `GET /api/categories`

Bowls:
- `POST /api/bowls/generate`
- `POST /api/bowls/regenerate`

Saved bowls:
- `GET /api/saved-bowls`
- `POST /api/saved-bowls`
- `PATCH /api/saved-bowls/:id` (soft delete via `deleted_at` timestamp)

AI:
- `POST /api/ai/pairing-suggestions`

Playful bowl name generation is an internal backend service invoked as part of
the Build Mode, Generate Mode, and applicable demo-generation flows. It is not
exposed as a separate endpoint. AI failures use the existing fallback naming
behavior and must not block generation.

### Response Principles

Responses should be:
- predictable
- JSON-based
- easy for the frontend to consume
- explicit about validation and auth failures

## 11. Deployment Architecture

- frontend deployed separately as a static React/Vite app
- backend deployed separately as a Flask API service
- PostgreSQL hosted separately
- environment variables manage API URLs, DB connection, JWT secret, and AI credentials

This separation supports local and production environment independence.

## 12. Implementation Boundaries

Use this document as the source of truth for:
- stack choices
- folder structure
- model design
- API shape
- generation implementation
- AI system boundaries

See `PRD.md` for:
- product goals
- user-facing behavior
- UX principles

See `ui-system.md` for:
- frontend visual system
- composition fingerprint rendering rules
- BowlCard structure
- category color and shape systems
- ingredient chip behavior
