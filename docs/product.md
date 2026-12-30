# BowlMix product requirements

BowlMix helps people decide what to eat by turning ingredients they have into flexible bowl ideas. The core experience is quick, playful, and designed for mobile use. The product focuses on meal inspiration and lightweight ingredient personalization.

## Core journeys

| Journey | Current behavior |
|---|---|
| Public demo | Visitors can generate and regenerate three read-only suggestions using active default ingredients. The demo has no account requirement, personalization, locks, exclusions, or saving. |
| Account | Users can register, log in, log out, update their profile, or deactivate their account. The shared demo account has restricted profile actions. |
| Build Mode | The user selects ingredients and receives one bowl with those selections. They can request optional pairing suggestions by category, edit the result name, save the bowl, return to their selections, or start over. |
| Generate Mode | The app returns three suggestions from the user's ingredient pool. Users can lock or exclude ingredients, regenerate with the same constraints, edit the constraints, or start over. They can edit a result name and save each result independently. |
| My Ingredients | Users can change availability and manage custom ingredients. Shared defaults are available to new users and custom ingredients are scoped to their creator. |
| Saved Bowls | Users can search saved bowls by displayed name, rename, and delete them. Each saved bowl retains the ingredients and visual metadata recorded when saved. Its composition stays fixed. |

## Bowl composition

Both modes use these category ranges. Generate Mode supports locks in up to three categories, and each category's locks must fit its composition limit. Every suggestion includes the locked ingredients. Build Mode preserves the user's selection.

| Category | Minimum | Maximum |
|---|---:|---:|
| Bases | 1 | 1 |
| Proteins | 1 | 2 |
| Vegetables | 1 | 3 |
| Toppings | 0 | 2 |
| Crunch | 0 | 1 |
| Sauces | 0 | 2 |
| Extras | 0 | 1 |

Authenticated generation uses ingredients that are active in the system and available to the user. If a required category has no eligible ingredients, the user gets feedback so they can revise the selection or constraints. Pairing suggestions can show unavailable ingredients as options to re-enable.

## Product and UX principles

- Let visitors experience the core generation flow before signing up.
- Keep the difference between manual Build Mode and automatic Generate Mode clear.
- Use AI for optional bowl naming and pairing suggestions. Users stay in control of ingredient selection and can use the core flows if the provider is unavailable.
- Use fingerprints to help users compare bowls and ingredient chips to show the exact composition.
- Prioritize small screens and make loading, empty, and error states actionable.

The [architecture](architecture.md) describes the implementation behind these flows. The [MVP PRD](archive/mvp/PRD.md) preserves the original product rationale and scope.
