# BowlMix UI System

## 1. Purpose

This document is the canonical frontend UI system for BowlMix.

Use it as the source of truth for:
- visual system
- design tokens
- reusable UI components
- interaction patterns
- responsive behavior
- screen-level UI definitions
- BowlCard rendering
- Ingredient Chip rendering
- Composition Fingerprint rendering
- frontend rendering responsibilities

Use other docs for non-UI concerns:
- `PRD.md` for product behavior and scope
- `architecture.md` for technical architecture and APIs
- `decisions.md` for finalized product and implementation constraints
- `ai-context.md` for coding guidance
- `roadmap.md` for sequencing

---

## 2. UI Philosophy

BowlMix should feel:
- modular
- playful
- lightweight
- tactile
- collectible
- fast to scan
- mobile-first

Core UI rules:
- chips are the source of truth for exact bowl composition
- fingerprints support recognition and comparison, not precision
- actions stay visually secondary to bowl content
- layouts should reduce friction, not feel like dashboards
- clarity wins over decoration

Avoid:
- nutrition-app styling
- dense enterprise panels
- literal ingredient illustration systems
- visual treatment that competes with chips

---

## 3. Design Tokens

The current token definitions live in `frontend/src/styles/variables.css`. The tables below follow the existing CSS names and values. Component-specific appearance and interaction rules remain design guidance until implemented in CSS Modules.

### Colors

| Token | Value | Usage |
|---|---|---|
| `--color-app-bg` | `#E8D9D1` | App background |
| `--color-surface` | `#FFFFFF` | Content surfaces |
| `--color-text` | `#2B2B2B` | Primary text |
| `--color-text-muted` | `#8D8D8D` | Muted text |
| `--color-primary` | `#F28C7E` | Brand and primary actions |
| `--color-primary-soft` | `#F8BEB8` | Soft brand accents |
| `--color-primary-hover` | `#E97868` | Primary hover |
| `--color-primary-active` | `#D96555` | Primary pressed |
| `--color-primary-focus` | `#F28C7E` | Primary focus color |
| `--color-neutral` | `#D9D9D9` | Neutral surfaces |
| `--color-neutral-strong` | `#A3A3A3` | Strong neutral |
| `--color-neutral-disabled` | `#C4C4C4` | Disabled neutral |
| `--color-neutral-hover` | `#CFCFCF` | Neutral hover |
| `--color-neutral-active` | `#BFBFBF` | Neutral pressed |
| `--color-border` | `#DDDDDD` | Borders |
| `--color-disabled-bg` | `#D9D9D9` | Disabled background |
| `--color-disabled-text` | `#8D8D8D` | Disabled text |
| `--color-info-bg` | `#E9D7C1` | Information or warning background |
| `--color-info-border` | `#EEC655` | Information or warning border |
| `--color-overlay` | `rgba(0, 0, 0, 0.45)` | Modal overlay |
| `--color-available` | `#F28C7E` | Available state |
| `--color-available-disabled` | `#F8BEB8` | Disabled available control |
| `--color-unavailable` | `#A3A3A3` | Unavailable state |
| `--color-unavailable-disabled` | `#C4C4C4` | Disabled unavailable control |

Dedicated success, error, and destructive color tokens are not currently defined. Define them when implementing the corresponding feedback or actions. Check text contrast and focus visibility before using muted or brand colors for text and focus indicators.

### Category colors

| Category | Token | Value | Soft token value |
|---|---|---|---|
| bases | `--color-category-bases` | `#AF8775` | `#D5C0B6` |
| proteins | `--color-category-proteins` | `#ED8A77` | `#E9B9B2` |
| vegetables | `--color-category-vegetables` | `#C4C065` | `#DEDBA8` |
| toppings | `--color-category-toppings` | `#EEC655` | `#F7E5B1` |
| crunch | `--color-category-crunch` | `#D6BFDC` | `#E3D4E7` |
| sauces | `--color-category-sauces` | `#EDABAF` | `#F5D1D3` |
| extras | `--color-category-extras` | `#98D2D4` | `#D6EDEE` |

Soft tokens append `-soft` to each category token. The matching `--cat-*` aliases map backend color keys to these colors. `--color-category-fallback` uses `--color-neutral`.

Color rules

- category colors stay stable across chips, selectors, BowlCards, filters, and fingerprints
- semantic states must not replace category meaning
- unavailable states use muted treatment and an explicit state cue
- state must never be communicated by color alone

### Typography

`--font-family-base` is `"Plus Jakarta Sans", system-ui, sans-serif`. The font must be available to the browser for the primary family to render.

| Token | Value | Usage |
|---|---|---|
| `--text-page-title` | `1.5rem` | Page titles |
| `--text-section-title` | `1rem` | Section titles |
| `--text-card-title` | `1.25rem` | Card titles |
| `--text-body` | `0.875rem` | Body text |
| `--text-chip` | `0.875rem` | Chip labels |
| `--text-input` | `0.875rem` | Inputs |
| `--text-label` | `0.875rem` | Labels |
| `--text-button` | `1rem` | Main buttons |
| `--text-button-sm` | `0.75rem` | Small buttons |
| `--text-helper` | `0.625rem` | Helper text |

Weights use `--font-weight-regular` (400), `--font-weight-medium` (500), and `--font-weight-bold` (700). Semantic aliases include `--font-weight-body`, `--font-weight-label`, `--font-weight-button`, and `--font-weight-title`.

Keep helper text readable. The current helper size is small and should be reviewed in the rendered UI. A separate display size for the landing hero remains undefined.

### Spacing

| Token | Value |
|---|---|
| `--space-2xs` | `0.25rem` |
| `--space-xs` | `0.5rem` |
| `--space-sm` | `0.75rem` |
| `--space-md` | `1rem` |
| `--space-lg` | `1.25rem` |
| `--space-xl` | `1.5rem` |
| `--space-2xl` | `2rem` |
| `--space-3xl` | `2.5rem` |
| `--space-4xl` | `3rem` |

Use the component and layout aliases in `variables.css` for page gutters, section gaps, card padding, field gaps, chip gaps, and button gaps. Keep tight spacing within controls and generous spacing between sections.

### Border radius

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `0.5rem` | Small controls |
| `--radius-md` | `1.25rem` | Medium rounded surfaces |
| `--radius-lg` | `2.5rem` | Large rounded surfaces |
| `--radius-button` | `var(--radius-sm)` | Buttons |
| `--radius-card` | `var(--radius-sm)` | Standard cards |
| `--radius-demo-card` | `var(--radius-md)` | Demo cards |
| `--radius-bowl-card` | `var(--radius-lg)` | Bowl cards |
| `--radius-modal` | `var(--radius-sm)` | Modals |
| `--radius-ingredient-card` | `var(--radius-sm)` | Ingredient cards |

Chips use pill geometry. A pill radius token is not currently defined. Buttons use rounded rectangles.

### Button sizing

The following tokens exist for future Button styling. Map S, M, and L to the sm, md, and lg tokens respectively when implementing the component.

| Size | Height | Vertical padding | Horizontal padding |
|---|---|---|---|
| S | `--button-height-sm` (2rem) | `--button-padding-y-sm` (0.5625rem) | `--button-padding-x-sm` (0.75rem) |
| M | `--button-height-md` (2.5rem) | `--button-padding-y-md` (0.75rem) | `--button-padding-x-md` (1rem) |
| L | `--button-height-lg` (3.5rem) | `--button-padding-y-lg` (1.25rem) | `--button-padding-x-lg` (1.5rem) |

Check the combined padding, line height, and border when applying height tokens. Button variant styling and loading behavior remain to be implemented.

### Shadows

| Token | Value | Usage |
|---|---|---|
| `--shadow-sm` | `0 2px 6px rgba(43, 43, 43, 0.08)` | Subtle elevation |
| `--shadow-md` | `0 6px 16px rgba(43, 43, 43, 0.10)` | Medium elevation |
| `--shadow-lg` | `0 12px 32px rgba(43, 43, 43, 0.14)` | Strong elevation |

Semantic aliases are `--shadow-card` (sm), `--shadow-modal` (lg), and `--shadow-floating-action` (md). Keep elevation changes subtle.

### Breakpoints and layout widths

| Token | Value |
|---|---|
| `--breakpoint-sm` | 576px |
| `--breakpoint-md` | 768px |
| `--breakpoint-lg` | 992px |
| `--breakpoint-xl` | 1200px |
| `--breakpoint-xxl` | 1400px |

These values follow Bootstrap breakpoint names. CSS media queries use literal breakpoints. The current Bootstrap container padding override switches to desktop padding at 1024px.

Layout maximum widths are `--layout-max-width-sm` (420px), `--layout-max-width-md` (720px), `--layout-max-width-lg` (960px), and `--layout-max-width-xl` (1120px). Semantic aliases include `--layout-auth-width`, `--layout-content-width`, and `--layout-readable-width`.

---

## 4. Visual Identity

The BowlMix visual identity should communicate:
- modular food composition
- calm energy
- softness
- collectible variety

Identity rules:
- warm neutral backgrounds and bright category accents
- white or near-white surfaces for content
- rounded geometry across cards, inputs, and selectors
- fingerprints provide the signature visual moment
- chips stay clearer than any decorative treatment

---

## 5. Layout System

Page layout:
- mobile-first single-column structure by default
- clear vertical flow: header, controls, results, secondary actions
- content should sit in centered containers with generous side padding on large screens

Section layout:
- use stacked sections for forms, results, and collections
- group controls above the content they affect
- keep category labels visually attached to their chip groups

Navigation layout:
- public pages can use a light top nav
- protected pages should favor simple app navigation
- navigation should not visually dominate the generator flow

Result layout:
- mobile: stack BowlCards vertically
- tablet and desktop: allow wider spacing or multi-column layouts only if comparison stays easy

---

## 6. Reusable Components

The names below describe UI roles. Several frontend components use different names or combine roles. Current scaffolds include `Button` (primary, secondary, tertiary and AI variants), `BowlFingerprint`, `GenerationModeTabs`, `IngredientSelectionModal`, `SearchInput`, `Modal`, `ErrorMessage`, and `LoadingState`. Treat the component list as design guidance until each component is implemented.

For button references throughout this document, use `Button` with the corresponding variant. The ghost role maps to the proposed tertiary variant; the AI variant and destructive styling still need visual definitions. The scaffold does not yet render variant, size, or icon styling. Navigation placement and the mapping of remaining component roles are still open.

Core layout components:
- `PublicLayout`
- `ProtectedLayout`
- `AppHeader`
- `SectionHeader`
- `BottomNavigation`

Core bowl components:
- `BowlCard`
- `CompositionFingerprint`
- `CategoryChipGroup`
- `IngredientChip`
- `BowlActionRow`

Core form components:
- `ModeSelector`
- `IngredientSelector`
- `CategorySelectorSection`
- `ConstraintSummary`
- `TextInput`
- `InlineToggle`
- `PrimaryButton`
- `SecondaryButton`
- `GhostButton`

Core feedback components:
- `EmptyState`
- `LoadingSkeleton`
- `InlineError`
- `ToastFeedback`
- `ConfirmModal`

Component rules:
- build reusable components around UI behavior, not page names
- keep category styling token-driven
- keep chips, selectors, and BowlCards visually consistent across screens
- avoid creating screen-specific variants when composition can solve the layout

---

## 7. Ingredient Chip System

Ingredient chips are the primary exact-composition component.

### Structure

Each chip can include:
- ingredient label
- category color cue
- optional state icon or remove icon

Recommended anatomy:
- pill container
- optional leading marker
- label
- optional trailing control

### Visual Rules

- use pill geometry (for example, 999px); no shared pill token is currently defined
- keep text as the most readable element
- use white or near-white as the default chip surface
- use category color as accent, not full-surface dominance
- long labels should truncate gracefully before the chip breaks shape

### States

Required states:
- default
- selected
- unavailable
- suggested
- locked
- excluded
- disabled
- removable

State rules:
- `selected`: stronger border or fill accent
- `unavailable`: muted surface plus explicit icon or label cue
- `suggested`: subtle assistive treatment, never stronger than selected
- `locked`: clearly distinct from selected
- `excluded`: clearly distinct from unavailable
- `disabled`: non-interactive without implying deletion

### Interaction Rules

- tap target must be mobile-friendly
- state changes should be immediate
- hover should enhance but never be required
- focus state must be visible
- behavior must stay consistent within the same screen context

---

## 8. Composition Fingerprint System

The Composition Fingerprint is BowlMix's abstract bowl graphic.

### Purpose

It exists to provide:
- visual recognition
- fast comparison
- bowl personality
- collectible identity

It does not replace chips as the exact composition source.

### Rendering Model

The fingerprint is assembled from:
- category color keys
- shape family keys
- ingredient pattern keys
- density rules
- deterministic arrangement variation

### Category Mapping

| Category | Color token | Shape family |
|---|---|---|
| bases | `--cat-bases` | grains |
| proteins | `--cat-proteins` | blocks |
| vegetables | `--cat-vegetables` | blobs |
| toppings | `--cat-toppings` | tokens |
| crunch | `--cat-crunch` | flakes |
| sauces | `--cat-sauces` | drizzles |
| extras | `--cat-extras` | sparks |

### Shape Families

| Shape family | Visual direction |
|---|---|
| grains | small pebbles / clustered grains |
| blocks | rounded chunks / rectangles |
| blobs | organic circles / leaf-like blobs |
| tokens | small discs / capsules |
| flakes | speckles / crumbs / shards |
| drizzles | ribbons / waves / arcs |
| sparks | accent marks / tiny bursts |

Rules:
- shape families stay stable by category
- ingredients inherit category shape family
- exact ingredient identity stays in chips, not custom illustrations

### Pattern Keys

Approved reusable patterns:
- solid
- dots
- stripes
- grid
- speckled
- ring
- split

Rules:
- patterns are ingredient-level variation keys
- new ingredients reuse existing patterns
- patterns should be renderable with CSS-friendly primitives

Custom ingredient pattern assignment rules:
- custom ingredients should receive a `visual_pattern` automatically when created
- the user selects the category, not the pattern
- the assigned pattern should be chosen randomly from the approved reusable pattern list
- categories define shape family, not pattern eligibility
- bases, proteins, and vegetables should still feel visually varied in practice, so the system should avoid collapsing new custom ingredients into the same repeated pattern too often
- once assigned, a custom ingredient's `visual_pattern` should remain stable and user-editing should not expose direct pattern changes
- if a soft-deleted custom ingredient is effectively reactivated by recreating the same user/category/name combination, it should reuse its previous `visual_pattern` instead of rolling a new one
- pattern assignment randomness should happen only at creation time; rendering-time variation should still come from the fingerprint system's stable seed and layout rules

---

## 9. BowlCard System

BowlCard is the primary bowl presentation surface.

### Structure

Required order:
1. name area
2. composition fingerprint
3. category-grouped chips
4. action row

Name area can include:
- bowl name
- optional editable naming control where supported
- lightweight metadata if needed by context

### Context Behavior

Build Mode:
- primary bowl should receive stronger emphasis
- related variations should stay visually connected

Generate Mode:
- all result cards should feel equally comparable

Saved Bowls:
- actions should prioritize browsing and maintenance

### States

Required states:
- loading
- generated
- saved
- empty
- contains unavailable ingredients

Rules:
- loading uses skeleton structure that preserves final shape
- saved state should feel confirmed, not locked down
- unavailable ingredients remain visible in chip groups
- empty cards should guide the next action

---

## 10. Forms and Selectors

Form design rules:
- keep forms lightweight and vertically scannable
- group inputs by category or task
- place the primary action close to the edited inputs
- use helper text sparingly

Ingredient selectors:
- group options by category
- keep category labels persistent
- show unavailable options with explicit muted treatment
- support inline availability control where the screen allows it

Mode selector:
- should clearly separate Build and Generate
- active mode must read immediately without explanation

Constraint summary:
- show selected constraints in a compact chip-based summary
- keep lock and exclusion states visually distinct

Buttons:
- buttons use rounded rectangles
- primary actions use `--color-cta-primary`
- secondary actions stay visually quieter
- destructive actions use semantic destructive styling, not category styling

---

## 11. Interaction States

Every interactive component should define:
- default
- hover
- focus-visible
- active / pressed
- disabled
- loading where applicable

Interaction rules:
- focus styles must be clearly visible on light surfaces
- pressed states should feel tactile, not dramatic
- loading should preserve layout and prevent accidental duplicate actions
- confirmation feedback should be fast and lightweight

---

## 12. Motion System

Motion principles:
- lightweight
- fast
- supportive
- optional under reduced motion

Approved motion patterns:
- chip pop on selection
- BowlCard reveal on result entry
- subtle shuffle or fade between generated result sets
- compact save confirmation feedback

Motion rules:
- keep durations short, typically `120ms` to `240ms`
- avoid blocking transitions between user action and visible result
- if motion is removed, information hierarchy must still work

---

## 13. Responsive System

Mobile-first rules:
- default to single-column flows
- keep primary actions within comfortable thumb reach
- avoid layouts that require horizontal scrolling for core tasks

Responsive rules by area:

Forms:
- stack fields vertically on mobile
- allow horizontal grouping only when it improves scan speed on wider screens

Chip groups:
- wrap naturally
- never depend on hover-only affordances
- keep labels attached to the correct group when wrapped

Bowl results:
- stack on mobile
- allow columns on larger screens only when comparison remains easier than scrolling

Navigation:
- keep destination count low
- avoid competing with core generate/build actions

---

## 14. Screen Specifications

### Landing

Purpose:
- explain BowlMix quickly
- communicate Build vs Generate at a glance
- move users toward demo or auth

UI elements:
- hero section
- short value explanation
- mode comparison block
- sample BowlCards
- primary CTA and auth links

Reusable components used:
- `PublicLayout`
- `SectionHeader`
- `BowlCard`
- `PrimaryButton`
- `SecondaryButton`

Important states:
- default
- compact mobile hero

Responsive considerations:
- keep hero concise on mobile
- stack comparison content vertically before desktop

### Public Demo

Purpose:
- demonstrate the core generation loop before signup

UI elements:
- simplified mode intro
- generator form
- result card list
- signup prompt

Reusable components used:
- `PublicLayout`
- `ModeSelector`
- `IngredientSelector`
- `BowlCard`
- `EmptyState`
- `LoadingSkeleton`

Important states:
- pre-generate empty
- loading
- generated results
- inline error

Responsive considerations:
- keep form above results
- stack result cards on mobile

### Login

Purpose:
- authenticate existing users with minimal friction

UI elements:
- email input
- password input
- submit button
- link to signup

Reusable components used:
- `PublicLayout`
- `TextInput`
- `PrimaryButton`
- `InlineError`

Important states:
- default
- submitting
- validation error

Responsive considerations:
- keep form narrow and centered
- avoid decorative content that pushes the form below the fold

### Signup

Purpose:
- create an account quickly

UI elements:
- username input
- email input
- password input
- submit button
- link to login

Reusable components used:
- `PublicLayout`
- `TextInput`
- `PrimaryButton`
- `InlineError`

Important states:
- default
- submitting
- validation error

Responsive considerations:
- same compact form treatment as login

### Generator Dashboard

Purpose:
- serve as the main authenticated creation surface

UI elements:
- mode selector
- current mode form
- result area
- save and maintenance actions

Reusable components used:
- `ProtectedLayout`
- `ModeSelector`
- `ConstraintSummary`
- `BowlCard`
- `EmptyState`
- `LoadingSkeleton`

Important states:
- no results yet
- loading
- generated results
- recoverable empty or error state

Responsive considerations:
- keep controls above results
- preserve a clear top-to-bottom flow on mobile

### Build Mode

Purpose:
- support manual bowl composition

UI elements:
- category selector sections
- selected ingredient chips
- suggestion area where supported
- generate action

Reusable components used:
- `CategorySelectorSection`
- `IngredientChip`
- `IngredientSelector`
- `PrimaryButton`

Important states:
- partially built
- valid selection ready
- category validation feedback

Responsive considerations:
- category sections should stack
- keep selected chips highly visible on small screens

### Generate Mode

Purpose:
- support fast, constraint-based bowl exploration

UI elements:
- ingredient selectors
- lock and exclusion controls
- compact constraint summary
- generate action

Reusable components used:
- `CategorySelectorSection`
- `IngredientChip`
- `ConstraintSummary`
- `PrimaryButton`
- `SecondaryButton`

Important states:
- unconstrained
- constrained
- loading
- generated results

Responsive considerations:
- keep lock and exclusion cues readable at chip size
- avoid over-dense control groupings on mobile

### My Ingredients

Purpose:
- manage personal ingredient availability and custom items

UI elements:
- category groups
- ingredient list or cards
- availability toggles
- add-item form

Reusable components used:
- `ProtectedLayout`
- `SectionHeader`
- `IngredientChip`
- `InlineToggle`
- `TextInput`
- `PrimaryButton`

Important states:
- populated list
- empty custom state
- saving or updating
- inline error

Responsive considerations:
- keep toggles easy to hit on touch devices
- prioritize category grouping over dense grid layouts

### Saved Bowls

Purpose:
- browse and manage saved bowl snapshots

UI elements:
- saved BowlCard list
- rename control
- delete control
- empty collection state

Reusable components used:
- `ProtectedLayout`
- `BowlCard`
- `ConfirmModal`
- `EmptyState`

Important states:
- empty collection
- populated collection
- rename flow
- delete confirmation

Responsive considerations:
- stack cards vertically on mobile
- keep card actions compact and readable

### Profile

Purpose:
- hold lightweight account and preference controls

UI elements:
- account fields
- session actions
- preference controls if present in MVP UI

Reusable components used:
- `ProtectedLayout`
- `TextInput`
- `PrimaryButton`
- `SecondaryButton`

Important states:
- default
- saving
- inline error

Responsive considerations:
- keep the page utility-focused and narrow

---

## 15. Empty / Loading / Error Patterns

Empty state rules:
- use friendly, direct language
- provide one clear next action
- avoid dead-end messaging

Loading state rules:
- prefer skeletons over blocking spinners
- preserve final layout where possible
- keep loading feedback close to the affected area

Error state rules:
- use compact inline messaging first
- explain recovery action when possible
- avoid technical language on user-facing screens

---

## 16. Accessibility

Accessibility requirements:
- sufficient text-to-background contrast
- visible keyboard focus states
- touch-friendly interactive targets
- reduced-motion support
- labels and icons that do not rely on color alone

UI-specific accessibility rules:
- chip states must be distinguishable by more than hue
- fingerprints are decorative support and should not be the only representation of bowl contents
- form feedback should be attached to the relevant field or section

---

## 17. Frontend Rendering Responsibilities

The frontend owns:
- design-token application
- responsive layout behavior
- BowlCard composition
- ingredient grouping and chip rendering
- Composition Fingerprint rendering
- interaction feedback and motion
- empty, loading, and error presentation

Rendering rules:
- backend data supplies stable visual keys, not final CSS
- frontend maps color keys, shape families, and pattern keys to visual output
- frontend may use a stable seed for fingerprint variation
- exact ingredient identity must always remain readable in chips
- fingerprint rendering must stay asset-light and CSS-friendly

Recommended fingerprint rendering flow:
1. `BowlCard` receives bowl data.
2. `BowlCard` groups ingredients by category.
3. `CompositionFingerprint` reads category and pattern keys.
4. The frontend maps each item to color, shape family, density, and layer rules.
5. Visual modules render inside the bowl container using reusable primitives.

---

## 18. Final Principles

If a design choice improves style but weakens scan speed, chip clarity, or bowl comparison, reject it.

The UI system should consistently prioritize:
- chips-first clarity
- modular visual consistency
- playful restraint
- mobile-first usability
- reusable rendering rules
- lightweight polish
