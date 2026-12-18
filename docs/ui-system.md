# BowlMix UI System

## 1. Principles

- Build mobile-first, with clear vertical flows and easy-to-scan controls.
- Use warm backgrounds, light surfaces, rounded geometry and restrained motion.
- Keep actions secondary to bowl content, except for the primary action in each flow.
- Ingredient chips communicate exact composition. Fingerprints support recognition and comparison.
- Keep category colors consistent across chips, selectors, cards and fingerprints.
- Use text or icons alongside color to communicate state.

## 2. Tokens and styling

`frontend/src/styles/variables.css` defines the current token names and values. Use these tokens in CSS Modules. Global styles own typography and resets, with Bootstrap used for layout and base behavior.

| Role | Tokens |
|---|---|
| Background and surfaces | `--color-app-bg`, `--color-surface` |
| Text | `--color-text`, `--color-text-muted` |
| Primary actions | `--color-primary`, `--color-primary-hover`, `--color-primary-active`, `--color-primary-focus` |
| Neutral actions | `--color-neutral`, `--color-neutral-hover`, `--color-neutral-active` |
| Borders and disabled controls | `--color-border`, `--color-disabled-bg`, `--color-disabled-text` |
| Category accents | `--cat-*` aliases of `--color-category-*` |
| Typography | `--font-family-base`, `--text-*`, `--font-weight-*` |
| Spacing | `--space-*` and component spacing aliases |
| Radius | `--radius-button`, `--radius-card`, `--radius-demo-card`, `--radius-bowl-card`, `--radius-modal` |
| Elevation | `--shadow-card`, `--shadow-modal`, `--shadow-floating-action` |
| Responsive layout | `--breakpoint-*`, `--layout-*` |

Use the existing button height and padding tokens for S, M and L sizes. Chips use pill geometry; a shared pill token is still undefined. Semantic success, error and destructive colors remain to be defined. Review text contrast and focus visibility in rendered components.

## 3. Shared components

These are component roles and current scaffold names. Most components remain placeholders.

| Role | Component | Rules |
|---|---|---|
| Actions | `Button` | Native button or router link; primary, secondary, tertiary and AI variants; S/M/L sizes. Primary uses brand color, secondary is quieter, tertiary covers the ghost role. |
| Content surface | `ContentCard` | Group related content with token-based spacing and radius. |
| Titles | `PageTitle` | Use a clear heading hierarchy with existing typography tokens. |
| Search | `SearchInput` | Provide an accessible label and visible focus. |
| Dialog | `Modal` | Support confirmation and form content, keyboard operation and focus restoration. |
| Feedback | `InfoBox`, `ErrorMessage`, `LoadingState` | Keep feedback close to the affected content and provide recovery guidance for errors. |
| Navigation | `AppHeader`, `Logo` | Keep navigation compact and provide accessible names for controls. |
| Mode selection | `GenerationModeTabs` | Make the active Build or Generate mode immediately clear. |
| Ingredient selection | `IngredientSelectionModal`, `IngredientRow` | Group by category and distinguish availability and selection. |

Buttons use rounded rectangles and visible hover, focus, pressed and disabled states. Destructive actions use semantic styling. AI appearance, destructive variant support, icon sizing and loading API remain open.

Avoid creating a separate component for each visual variant when a shared component can express it.

## 4. Bowl and ingredient UI

### BowlCard

Display the name, fingerprint, category-grouped chips and action row in that order. Show name editing and saving only where the flow permits them. Build Mode may emphasize the primary bowl; Generate Mode results have equal weight.

Keep saved and unavailable states readable. Loading skeletons should preserve the final card shape. Empty states should suggest a next action. Public Demo results are read-only.

### IngredientChip

Use a pill with a readable label, a category accent and optional state or remove control. Use a light surface and truncate long labels gracefully.

- Selected chips have a stronger border or fill.
- Unavailable chips use muted styling and an explicit cue.
- Suggested chips stay quieter than selected chips.
- Locked and excluded states remain visually distinct.
- Disabled chips are non-interactive. Removable chips expose a labeled control.

Selection, availability and lock state can coexist. Keep interaction targets touch-friendly and focus visible.

### Composition fingerprint

`BowlFingerprint` renders the abstract composition using stable category color keys, shape families and ingredient pattern keys.

| Category | Color alias | Shape family |
|---|---|---|
| Bases | `--cat-bases` | Grains |
| Proteins | `--cat-proteins` | Blocks |
| Vegetables | `--cat-vegetables` | Blobs |
| Toppings | `--cat-toppings` | Tokens |
| Crunch | `--cat-crunch` | Flakes |
| Sauces | `--cat-sauces` | Drizzles |
| Extras | `--cat-extras` | Sparks |

Shape families stay stable by category. Approved patterns are solid, dots, stripes, grid, speckled, ring and split. Render with CSS-friendly primitives and a stable seed for arrangement. Module counts, placement and density rules still need definition.

Assign custom ingredient patterns automatically at creation. Reuse the previous pattern when the same soft-deleted ingredient is reactivated. Users choose the category and cannot edit the pattern. Avoid excessive repetition in common categories.

Saved bowl fingerprints use snapshot keys so their appearance remains stable.

## 5. Interaction and accessibility

- Define default, hover, focus-visible, pressed and disabled states where applicable.
- Make keyboard focus visible, use accessible names and maintain sufficient contrast.
- Preserve layout during loading and prevent duplicate submissions.
- Place errors near the affected field or section and explain how to recover.
- Keep unavailable ingredients visible with explicit state cues where appropriate.
- Use short, supportive transitions, typically 120–240ms. Respect reduced-motion preferences.
- Prefer skeletons for content loading. Keep feedback near the affected area.

## 6. Layout and responsive behavior

- Stack forms and results on mobile. Allow columns on wider screens when comparison remains easy.
- Keep primary actions near the relevant inputs and within comfortable reach.
- Let chips wrap while keeping category labels attached to their groups.
- Avoid horizontal scrolling for core tasks and hover-only controls.
- Keep navigation compact. The mobile choice between a menu and bottom navigation remains open.

Screen-specific behavior belongs in `PRD.md`. Define detailed screen layouts as those screens are implemented.

## Open decisions

- Button AI and destructive appearance, loading API and icon sizing.
- Shared focus ring, minimum touch target and semantic feedback colors.
- Modal dismissal and focus behavior, including destructive confirmation.
- Fingerprint placement, density and module counts.
- Mobile navigation placement and remaining component API contracts.
