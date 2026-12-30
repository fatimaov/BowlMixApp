# BowlMix agent instructions

## Read before working on a feature

- [Product](docs/product.md) describes the current user-facing behavior.
- [Architecture](docs/architecture.md) maps the current implementation.
- [Engineering rules](docs/engineering-rules.md) define the project-wide constraints.
- [Feature specifications](docs/features/) contain the scope and acceptance criteria for individual changes. Use the [template](docs/features/template.md) when writing a spec.
- The [MVP archive](docs/archive/mvp/) provides historical product, architecture, and UI context.

## Feature workflow

1. Discuss the feature with the maintainer and get approval for the requirements and any technical decisions needed for the spec.
2. Draft the specification under `docs/features/` using the approved decisions. Surface unresolved questions for the maintainer.
3. Wait for explicit approval of the specification before changing the implementation.
4. Implement and verify the approved scope. Update affected READMEs and current documentation. Report results and any checks that could not be run for review.

Check the relevant code before writing or implementing a spec. If the code and current docs disagree, the spec conflicts with a project rule, or implementation requires a new technical decision, ask the maintainer to resolve the affected point. A spec approval authorizes the changes described in that spec.

## Writing and commits

- Write clear, specific, concise feature specs, documentation, and PR descriptions. Apply the `natural-writing` skill when available.
- When asked to commit, apply the `conventional-commits` skill when available. Use a Conventional Commit that describes the actual diff. Add a body when it helps explain the change.

## Library documentation

Use Context7 for current library, framework, SDK, API, CLI, or cloud-service documentation. Resolve the library ID first unless an exact ID was provided, then query with the full question. Prefer the relevant version where available. Skip Context7 for refactoring, writing scripts from scratch, business-logic debugging, code review, and general programming concepts when no library documentation is needed.
