# BowlMix Frontend

React + TypeScript + Vite frontend for BowlMix. The frontend owns the application shell, routing, shared UI, client-side state, and communication with the Flask API.

The frontend app is available at [https://bowlmix-app.vercel.app/](https://bowlmix-app.vercel.app/).

## Current Project Status

The frontend includes the landing page, public demo, authentication forms, saved bowls, profile management, and My Ingredients. The generator dashboard supports Build Mode and Generate Mode, including loading, results, editing, and error recovery. Shared UI and API services support these flows.

## Features

- React, TypeScript, and Vite application with Bootstrap and CSS Modules for styling.
- Shared TypeScript types for API responses, authentication, categories, ingredients, bowls, and saved bowls.
- React contexts and reducers for authentication, category metadata, and user ingredients.
- Typed API services with shared request, authentication header, and error handling.
- React Router routes with a `ProtectedRoute` guard for authenticated pages.
- Shared mobile-first UI components for headers, buttons, page titles, cards, and ingredient chips.
- Bowl visualization components for fingerprints, loading skeletons, and swipeable results.
- Asset preloading for the landing logo and public demo photo.
- Vercel SPA rewrites for direct links and client-side routing.

## Implemented UI

- `App`: centered, mobile-first layout for all routes.
- `Landing`: links to the demo, signup, and login.
- `About`: explains the MVP, AI limitations, stored data, and contact options.
- `PublicDemo`: generates bowls and displays read-only results, loading, and errors.
- `Login` and `Signup`: authentication and account creation forms.
- `SavedBowls`: searches by displayed name, renames, and removes saved bowl snapshots.
- `MyProfile`: updates profile details and password, and confirms account deactivation.
- `MyIngredients`: searches, adds, edits, and deletes custom ingredients and manages availability.
- `GeneratorDashboard`: switches between generation modes.
- `BuildModeForm`: selects ingredients within category limits and requests pairing suggestions.
- `BuildModeResult`: displays the built bowl with edit and start-new actions.
- `GenerateModeForm`: manages locked and excluded ingredients within the documented limits.
- `GenerateModeResults`: displays three bowls with regeneration, edit-constraints, and start-new actions.
- `GeneratedBowlResult`: supports renaming and saving or removing generated bowls.
- `IngredientSelectionModal`: searches a category and confirms selections or updates availability.
- `AppHeader`: Go Back sends signed-in users to the dashboard and logged-out users from Login to Home. Other public pages use browser history with a Home fallback. The private burger menu provides navigation and logout.
- `Button`: styled actions and links.
- `PasswordField`: shared password input with a visibility toggle.
- `AvailabilitySwitch`: shared Bootstrap switch for ingredient availability.
- `Logo`: responsive vertical and horizontal logos.
- `ContentCard`: reusable content surface.
- `Modal`: shared form and confirmation dialogs.
- `ErrorMessage`: shared error alert.
- `PageTitle`: shared page heading and spacing.
- `IngredientChip`: category-colored chips with read-only, selected, addable, and availability states.
- `IngredientManagementItem`: displays ingredient details, availability, and permitted actions.
- `SearchInput`: reusable search field for ingredients and saved bowls.
- `BowlFingerprint`: visual bowl composition using category shapes and ingredient patterns.
- `BowlCard`: bowl name, fingerprint, and ingredient groups.
- `SavedBowlCard`: compact saved bowl card with rename and removal actions.
- `BowlCardSkeleton`: loading placeholder for a bowl card.
- `BowlCarousel`: swipeable bowl cards with a next-card preview and navigation dots.

## Requirements

- Node.js 22.20.0 (the expected version is documented in `.nvmrc`)
- npm (dependencies are locked in `package-lock.json`)
- `nvm` is optional but recommended

If you use `nvm`, run these commands from `frontend/`:

```bash
nvm install
nvm use
```

## Setup

Run commands from `frontend/`.

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and set the API URL:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

3. Start the frontend:

```bash
npm run dev
```

The default local URL is `http://localhost:5173`.

## Run with Docker

Use the [project Docker guide](../README.md#docker) to run the full app. The frontend is at `http://localhost:5173` and uses the API at `http://localhost:5000/api`. Docker runs Vite's development server.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/about` | Public information about BowlMix |
| `/demo` | Public demo |
| `/login` | Login |
| `/signup` | Sign up |
| `/app/generator-dashboard` | Protected generator dashboard |
| `/app/my-ingredients` | Protected ingredient management |
| `/app/saved-bowls` | Protected saved bowls |
| `/app/profile` | Protected profile |

## Common Commands

Run from `frontend/`.

```bash
npm run dev
npm run build
npm run preview
npm run lint
npx tsc --noEmit -p tsconfig.app.json
```

## How To Check

- Type-check: `npx tsc --noEmit -p tsconfig.app.json`
- Lint: `npm run lint`
- Build: `npm run build`

## Service Map

- `src/services/apiClient.ts`: shared API request handling, JSON parsing, auth headers, and error handling.
- `src/services/authService.ts`: registration, login, current-user, profile, and account deactivation requests.
- `src/services/categoriesService.ts`: category metadata requests.
- `src/services/userIngredientsService.ts`: ingredient loading, search, selector options, mutations, and availability updates.
- `src/services/demoService.ts`: public demo generation.
- `src/services/bowlsService.ts`: Build Mode and Generate Mode requests.
- `src/services/pairingSuggestionsService.ts`: Build Mode pairing suggestions.
- `src/services/savedBowlsService.ts`: saved bowl list, create, rename, and delete requests.

## Testing

- TypeScript validation passes with `npx tsc --noEmit -p tsconfig.app.json`.
- Lint passes with Fast Refresh warnings in the context files.
- Browser smoke checks covered the public demo, both generator modes, navigation warnings, and private page dialogs.
