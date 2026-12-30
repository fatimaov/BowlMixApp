# Saved Bowls search

Status: Approved

## Goal

Help signed-in users find a saved bowl by its displayed name on the Saved Bowls page, especially when their collection grows.

## Scope

- Add a search field to Saved Bowls using the list already fetched for the current user. Filter as the user types.
- Match any substring of the displayed bowl name, ignoring case and leading or trailing whitespace in the query. A renamed bowl is searchable by its displayed name.
- Search names only. Keep the existing newest-first order and show the full collection when the query is cleared or contains only whitespace.
- Show a distinct no-matches message when a search has no results. Preserve the existing empty collection, loading, and error states.
- Keep the existing rename and remove actions. After a successful API response, update the local list and apply the current query to the updated list.
- Leaving and returning to the page uses the existing fetch-on-navigation behavior and starts with an empty query.

Search is frontend-only. This scope excludes requests on typing, API or schema changes, caching, shared context, ingredient search, and sorting redesign.

## Approved decisions

The page owns the query and filters the fetched collection locally. The displayed `name` field is the search source, including the custom name returned after a rename. The API already returns the user's active bowls newest first.

Use [My Ingredients](../../frontend/src/pages/MyIngredients/MyIngredients.tsx) and [SearchInput](../../frontend/src/components/SearchInput/SearchInput.tsx) as precedents. Give the input an accessible Saved Bowls label and placeholder. Keep state near the page and preserve existing protected-route and API ownership checks, as described in the [product](../product.md), [architecture](../architecture.md), and [engineering rules](../engineering-rules.md).

## Implementation impact

Update the Saved Bowls page to hold the query and derive the visible list from its local bowls. Reuse SearchInput and adjust page styles as needed for mobile layout and visible focus. The existing card actions and saved-bowl service remain in use.

No backend contract, database, migration, or shared state changes are needed. Update the affected frontend README and product description when implementing the approved spec. Update architecture documentation if its description changes.

## Acceptance criteria and verification

| Observable outcome | Verification |
| --- | --- |
| The protected Saved Bowls page loads the current user's collection and shows a clearly named search field that can be used with a keyboard. | Browser smoke check while signed in. Tab to the field and verify its accessible name and visible focus. |
| Typing a middle substring with different capitalization and surrounding spaces immediately shows matching displayed names in their original newest-first order. | Search a collection with several names and compare the visible order with the unfiltered list. Inspect network activity while typing and verify no request is sent. |
| A term found only in an ingredient does not match unless it also appears in the bowl name. | Search for an ingredient absent from the bowl's displayed name. |
| Clearing the field or entering only whitespace restores the full list in its original order. | Clear a filtered query, then enter spaces and compare the list with the initial load. |
| A nonempty query with no matching names shows a no-matches message. An empty collection shows the existing empty-collection message. Loading and failed loads retain their existing feedback and retry behavior. | Check an unmatched query against a populated collection, an account with no bowls, and a delayed or failed list request. Retry the failed request. |
| Renaming a visible bowl calls the existing API. After success, the new displayed name determines whether it remains visible under the current query. Clearing the query reveals the updated bowl in its original position. A failed rename leaves the list unchanged and shows the existing error. | Rename a matching bowl to a nonmatching name, then clear the query and search for the new name. Repeat with a failed request. |
| Removing a visible bowl calls the existing API and removes it locally after success. The current query remains applied. A failed removal leaves the bowl visible and shows the existing error. | Remove a matching bowl while filtered, including the last match, then clear the query. Repeat with a failed request. |
| Leaving and returning starts with an empty query and fetches the collection again. Access remains restricted to the signed-in user. | Navigate away and back, inspect the list request and query, and verify the protected route still requires authentication. |

Run the frontend type-check, lint, and build commands documented in the [frontend README](../../frontend/README.md#how-to-check). Record browser smoke results and any checks that could not be run.

## Open questions

No material decisions remain open for the approved scope.
