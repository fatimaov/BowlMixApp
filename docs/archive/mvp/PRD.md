# BowlMix PRD

## 1. Product Vision

BowlMix is a lightweight web app for fast meal inspiration through customizable bowl generation.

The product should feel:
- fast
- playful
- low-friction
- visually satisfying
- flexible instead of restrictive

BowlMix exists to reduce food decision fatigue without turning meal inspiration into a heavy planning workflow.

It should not become:
- a calorie tracker
- a nutrition coaching product
- a rigid recipe platform
- a heavy inventory or pantry-management platform
- a productivity-heavy meal planner

## 2. Product Philosophy

The MVP is intentionally narrow. It favors a polished core loop over broad feature coverage.

Core principles:
- instant value with minimal setup
- customizable bowl generation based on ingredients and availability
- controlled randomness with lightweight user control
- mobile-first interaction design
- personalization through ingredients and availability
- inspiration without rigid recipes or meal planning
- AI as optional inspiration, not core decision-making
- lightweight interactions over heavy management workflows

## 3. Target Users

BowlMix is for people who want quick and flexible bowl ideas using the ingredients they already have, while also discovering new combinations and ingredient ideas without spending much time planning meals.

Primary users:
- students
- young professionals
- busy users who want low-effort meal inspiration
- people who enjoy customizable food combinations
- users who prefer flexible ideas over strict recipes
- users who want to creatively work with ingredients they already have

Common motivations:
- reduce the mental effort of deciding what to eat
- discover new ingredient combinations
- make better use of available ingredients
- reduce forgotten or wasted ingredients
- adapt meals to personal preferences or constraints
- stay flexible instead of following strict recipes
- get quick lunch or dinner inspiration

## 4. MVP Scope

### Included

- account creation, login, and logout
- personalized ingredient collection
- ingredient availability management
- Build Mode bowl creation
- Generate Mode bowl generation
- three-suggestion result sets in Generate Mode
- saved bowls
- lightweight playful AI-generated bowl names
- Build Mode AI pairing suggestions
- public demo access before authentication

AI-generated names are intended to feel playful, lightweight, and personality-driven rather than descriptive or recipe-like.
For technical naming and fallback behavior, see [Playful Bowl Name Generation](architecture.md#playful-bowl-name-generation).

### Out of Scope

- social or community features
- nutrition tracking
- shopping lists
- pantry inventory tracking
- advanced recommendation systems
- public creator bowls
- image uploads
- admin-facing product features

## 5. Core User Flows

### Build Mode Loop

```txt
build bowl in form -> optionally request AI pairing suggestions per category -> generate bowl -> optionally edit generated name -> save result -> edit bowl or start new bowl -> generate again
```

### Generate Mode Loop

```txt
set constraints -> generate 3 suggestions -> optionally edit generated names -> save one or more bowls -> regenerate bowls, edit constraints, or start new generation -> repeat
```

### First-Time User

- lands on BowlMix
- tries the public Generate Mode demo
- generates bowl suggestions using predefined ingredients
- regenerates suggestions to understand the exploration loop
- quickly understands the generation and remix concept
- can sign up to use personalized ingredients, save bowls, manage availability, and access both generation modes.

### Returning User

- logs in
- manages ingredient availability and custom ingredients
- generates bowls in Build Mode or Generate Mode
- saves favorite results
- returns later to review saved bowls

## 6. Core Product Behavior

### Bowl Composition Rules

BowlMix uses lightweight category composition rules to keep generated bowls recognizable, balanced, and easy to compare without turning the product into a rigid recipe or nutrition system.

A valid bowl follows these category ranges:

| Category | Minimum | Maximum |
|---|---:|---:|
| Bases | 1 | 1 |
| Proteins | 1 | 2 |
| Vegetables | 1 | 3 |
| Toppings | 0 | 2 |
| Crunch elements | 0 | 1 |
| Sauces | 0 | 2 |
| Extras | 0 | 1 |

Required categories:
- bases
- proteins
- vegetables

Optional categories:
- toppings
- crunch elements
- sauces
- extras

Build Mode must respect these limits when users manually select ingredients.

Generate Mode must use these ranges when creating suggestions automatically.

Locked ingredients in Generate Mode must also respect these category limits and cannot exceed the maximum ingredient count allowed for their category.

These rules exist to preserve clear bowl structure and visual consistency, not to enforce nutrition targets.

For backend enforcement, see [Composition Validation Rules](architecture.md#composition-validation-rules).

### Generation Modes

#### Build Mode

For its technical flow, see [Build Mode Architecture](architecture.md#build-mode).

Build Mode is user-led.

The user manually creates the main bowl, and BowlMix returns:
- the user-built bowl

Build Mode behavior:
- supports fully manual bowl creation
- supports category-specific AI pairing suggestions
- AI suggestions may regenerate per category
- AI suggestions use current bowl selections as context when available
- if no ingredients are selected yet, AI suggestions use the user's available ingredient pool
- AI suggestions never auto-add ingredients
- the generated bowl includes a playful AI-generated name
- users may edit AI-generated bowl name before saving
- does not use locks
- does not use exclusions
- does not support result-screen regeneration

After generation, users can:
- edit bowl
- start a new bowl
- save the bowl

Edit bowl returns to the Build Mode form with the current selections preserved.

Start new bowl clears all current selections and returns to the initial empty Build Mode state.

#### Generate Mode

For its technical flow, see [Generate Mode Architecture](architecture.md#generate-mode).

Generate Mode is app-led.

The app returns three automatically generated suggestions using the current constraints.

Generate Mode behavior:
- supports full generation
- supports semi-generation
- supports locked ingredients
- users may lock ingredients in a maximum of 3 categories
- each category may contain locked ingredients up to that category's maximum allowed ingredient count
- supports excluded ingredients
- supports result-screen regeneration
- generated bowls include playful AI-generated bowl names
- users may edit AI-generated bowl names before saving
- any generated result can be saved independently

Generate Mode locking rules:

- users may lock ingredients in a maximum of 3 categories
- locked ingredients must appear in all generated suggestions
- each category may contain locked ingredients up to that category's maximum composition limit
- attempts to lock ingredients in more than 3 categories should be prevented by the UI
- removing all locks from a category frees that category slot for another locked category
 
After generation, users can:
- regenerate bowls
- edit constraints
- start a new generation

Edit constraints returns to the Generate Mode form with the current constraints preserved.

Start new generation clears all constraints and returns to the initial empty Generate Mode state.

### Ingredient Availability

The app uses a predefined ingredient ecosystem plus user-created ingredients.

For authenticated users, new generation only uses ingredients that are:
- active in the system
- available for that user

Unavailable ingredients may still appear in ingredient selectors and suggestions, but remain visually differentiated and cannot be selected unless re-enabled by the user.

If a required category has no valid ingredients, the app should surface a clear empty or error state instead of silently using invalid ones.

Backend ingredient-pool filtering is described in [Ingredient Pool Rules](architecture.md#ingredient-pool-rules).

### Saved Bowls

Saved bowls are static MVP snapshots.

Users can:
- save bowls
- rename saved bowls
- view saved bowls
- delete saved bowls

Users cannot:
- edit saved bowl ingredient composition
- regenerate saved bowls
- remix saved bowls directly from saved history

Saved bowls preserve the bowl as it existed when saved, even if ingredient availability changes later.

For the snapshot data model, see [Result Persistence](architecture.md#result-persistence).

### Public Demo

The public demo provides a simplified Generate Mode experience using predefined default ingredients.

```text
generate → compare → regenerate
```

Public Demo behavior:
- supports bowl generation
- supports result-screen regeneration
- includes playful AI-generated bowl names
- uses predefined ingredients only
- does not support personalization
- does not support locked ingredients
- does not support excluded ingredients
- does not support Build Mode
- does not support saved bowls
- does not support editing generated bowl names
- does not support AI-assisted pairing suggestions

The demo endpoint is listed in [API Architecture](architecture.md#api-architecture).

## 7. UX Principles

### Fast and Clear

Core actions should feel immediate and contextual:
- switching modes
- generating bowls
- saving bowls
- updating ingredient availability


### Low Friction

Users should be able to get value without long setup flows. Personalization should deepen the experience, not block entry.

Ingredient availability updates and lightweight AI pairing suggestions should remain accessible directly within generation flows when possible.

Authenticated users should experience low-friction session persistence between visits when possible.
For JWT session handling, see [Architecture: Authentication](architecture.md#authentication).

### Playful but Controlled

The app should encourage experimentation through multiple suggestions, lightweight AI assistance, and controlled randomness while keeping users in control of bowl composition.

### Mobile-First

The primary interaction model should work well on small screens first, then expand for larger layouts.

### Lightweight Motion

Animations should support feedback and delight without slowing the product down.

## 8. Success Criteria

The MVP is successful if users can:
- understand the difference between Build Mode and Generate Mode
- generate bowl ideas within seconds
- personalize results through ingredients and availability
- regenerate Generate Mode results easily
- save favorite bowls without confusion
- use the app comfortably on mobile

The product should demonstrate:
- a clear and enjoyable core loop
- a coherent modular generation experience
- clean personalization through ingredient management
- lightweight AI enhancement without AI dependency

## 9. Reference Boundaries

Use this document as the source of truth for:
- user-facing behavior
- product philosophy
- MVP scope
- UX principles

See [architecture.md](architecture.md) for:
- technical implementation
- database design
- API structure
- generation system internals

See [ui-system.md](ui-system.md) for shared visual and interaction guidance, including mobile-first layout, reusable UI components, bowl fingerprints, ingredient chips, and accessibility. Screen-specific designs belong in Figma.
