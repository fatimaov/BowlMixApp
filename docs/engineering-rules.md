# BowlMix engineering rules

These are the existing constraints carried forward from the MVP. When a feature needs to change one, record the proposed change in the spec and get the maintainer's approval before implementation.

## Code and API boundaries

- Keep changes incremental and within the approved feature scope. Reuse existing code where it fits, and document why a new dependency is needed before adding it.
- Put reusable backend business logic in services. Use routes for authentication, request validation, and response mapping. Keep models focused on persistence and relationships.
- Use the backend API for database access and AI provider calls. Keep provider keys and other secrets on the backend and out of version control.
- Use the shared Fetch client and domain service modules for frontend API calls. Keep state near its consumers and use the existing Context and reducer pattern for genuinely shared state.
- Preserve existing API contracts unless the accepted change calls for an update. When a contract changes, update the frontend types and service consumers as applicable, along with the relevant OpenAPI paths and schemas.

## Data, generation, and AI

- Enforce account and resource ownership in the backend. Authenticate private routes, scope custom ingredients and saved bowls to the current user, and hash passwords before storing them.
- Keep system-level ingredient activity separate from per-user availability. New authenticated bowls may use only active, available ingredients. Preserve the same eligibility checks during fallback and return clear feedback when a required category cannot be filled.
- Keep Build and Generate as separate flows using shared composition validation. Keep locks, exclusions, and result-screen regeneration in Generate Mode. Regeneration reuses the previous constraints.
- Preserve saved bowl snapshots, including historical names and visual metadata, when source ingredients change. Only persist a generated bowl when the user explicitly saves it.
- Keep generation independent of AI. Validate provider output against existing active ingredients in scope, preserve local fallbacks, and require a user action to add a pairing suggestion to a bowl.

## Frontend and accessibility

- Start with mobile layouts, shared components, and existing design tokens. Use TypeScript, Bootstrap utilities, and CSS Modules in line with adjacent code.
- Use ingredient chips for exact composition and stable fingerprints for visual comparison.
- Give controls accessible names and visible focus. Use text or icons alongside color, preserve keyboard access in dialogs, and respect reduced motion. Show relevant loading, empty, and error states and prevent repeated submissions while a request is pending.

## Verification and documentation

- Verify the spec's acceptance criteria through the affected entry points. Use the existing [backend tests](../backend/README.md#testing) and [frontend checks](../frontend/README.md#how-to-check), with browser smoke checks for affected user flows.
- Update affected READMEs when setup, commands, or user-facing workflows change. Update the product and architecture docs when their descriptions change.
- Record what was tested and report any check that could not be run.
