# BowlMix UI System

This guide records the shared visual and interaction rules for BowlMix. Use Figma for screen references and this guide when building or updating reusable components. Product rules live in [PRD.md](PRD.md), and technical details live in [architecture.md](architecture.md).

## Design principles

- Start with the mobile layout. Keep the same centered, single-column app layout on desktop.
- Use warm backgrounds, light surfaces, rounded corners and restrained motion.
- Keep the main action easy to find. Use text and icons alongside color to communicate state.
- Use category chips to show the exact ingredients and fingerprints to help users compare bowls.

## Tokens and layout

[variables.css](../frontend/src/styles/variables.css) is the source of truth for colors, typography, spacing, radii, shadows and layout widths. Use these variables in CSS Modules. Global styles handle typography and resets, while Bootstrap supplies base styles and layout utilities.

The app uses `--layout-max-width-sm` as its maximum width and fills the available width on smaller screens. Use `PageTitle` for consistent heading placement. Keep navigation and primary actions easy to reach, and let long lists scroll within the available space when the surrounding controls need to stay visible.

## Shared components

| Component | Usage |
|---|---|
| `AppHeader` | Public pages show Go Back. Private pages use a right-side burger menu on mobile and desktop. Both use the horizontal logo. |
| `PageTitle` | Centers page headings with shared spacing. |
| `ContentCard` | Groups related content on a light surface. |
| `Button` | Use primary for the main action, secondary for a quieter action, tertiary for a surface action, and AI for pairing suggestions. Choose S, M or L and regular or bold independently. Use full or fixed width as the layout requires. |
| `Modal` | Use for forms and confirmations. Provide a clear title, close control, and cancel and confirm actions. |
| `InfoBox` and `ErrorMessage` | Show feedback close to the relevant action. Explain what happened and how to continue. |
| `SearchInput` | Keep the search icon aligned inside the field and provide an accessible label. |
| `AvailabilitySwitch` | Show whether an ingredient is available. Disable the switch while an update is pending. |
| `GenerationModeTabs` | Make the active Build or Generate mode clear. |
| `IngredientSelectionModal` and `IngredientRow` | Group ingredients by availability and distinguish selections that cannot be added again. |

## Bowls and ingredients

`BowlCard` displays the bowl name, fingerprint and category-grouped chips. Cards keep a consistent height and scroll the ingredient list when needed. Use `BowlCardSkeleton` to preserve the card layout while loading. `BowlCarousel` supports swiping and navigation dots.

Show rename and save controls only for private results. Public Demo results are read-only.

`IngredientChip` supports read-only, selected, addable and unavailable suggestion states. Selected chips have a remove control, addable chips have an add control, and unavailable suggestions show an availability switch. Keep labels readable and controls accessible.

## Bowl fingerprints

`BowlFingerprint` uses category colors and shape families from category metadata, plus the ingredient's approved pattern. Category sort order determines layering, with bases underneath later categories. Keep the arrangement stable for the same composition.

| Category | Color alias | Shape family |
|---|---|---|
| Bases | `--cat-bases` | Grains |
| Proteins | `--cat-proteins` | Blocks |
| Vegetables | `--cat-vegetables` | Blobs |
| Toppings | `--cat-toppings` | Tokens |
| Crunch | `--cat-crunch` | Flakes |
| Sauces | `--cat-sauces` | Drizzles |
| Extras | `--cat-extras` | Sparks |

Approved patterns are solid, dots, stripes, grid, speckled, ring and split. Saved bowls use snapshot metadata so their appearance stays stable when ingredients change.

## Interaction and accessibility

- Give controls accessible names and visible keyboard focus.
- Keep disabled and unavailable states clear. Prevent duplicate submissions while requests are pending.
- Show a skeleton while results load and provide a recovery action when a request fails.
- Keep dialogs keyboard accessible and return focus to the triggering control when they close.
- Use short transitions and respect reduced-motion preferences.
