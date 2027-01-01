# Email verification and password recovery

Status: Approved

## Goal

Require access to an email inbox before a new account can use BowlMix. Give existing users time to verify an address and let users with verified emails recover forgotten passwords. Keep the public demo available without an account.

## Scope

- Start registration with an email. Send a verification link and let the recipient choose a username and password before creating the account. Return them to login after registration.
- Show a check-inbox page with resend and email correction actions. A pending registration lasts 48 hours from its creation, including time away from the page. A link lasts up to 20 minutes and cannot outlive the registration. Resending does not extend the registration. Replacing a link invalidates the previous one.
- Allow existing users to sign in and use BowlMix during their verification grace period. Show a dismissible modal with the approximate days remaining, the deadline and a button to open the profile.
- Require the current password to request an email change. Keep the current address until the recipient confirms the new one. Use the same confirmation flow for an existing user verifying their current email.
- Keep password changes in the profile using the current and new passwords. Add a forgotten-password flow from login and profile for active accounts with verified emails.
- Enforce account deadlines and session invalidation in Flask. Schedule cleanup for expired registrations and accounts. Retain soft-deleted account data for now.
- Send transactional messages through the Gmail API using the project mailbox. Testing mode is acceptable for the current project stage. Marketing, temporary-email detection and permanent data deletion are outside scope.

## Approved decisions

The [product](../product.md), [architecture](../architecture.md) and [engineering rules](../engineering-rules.md) describe the current behavior. Existing profile email updates currently take effect immediately. This feature changes that behavior and adds password confirmation for email changes.

### Registration and links

1. The visitor enters an email and requests a link. Flask records a pending registration and its deadline, then sends the link.
2. The browser shows the check-inbox page. Only the browser that started the pending request may manage its address and resend through that request. Use a secret management capability stored in the originating browser and validated by Flask. Knowing an email alone must not permit changing someone else's pending request. A valid link can be opened in another browser to complete registration.
3. The link opens a public completion page. Suggest an available username using `bowlityourway000` as the starting format. Search numeric suffixes in order until an available name is found. The recipient can edit it. Ask for a password and confirmation.
4. On submission, Flask checks the link, its purpose and expiry, the registration deadline, username and email availability, and password rules. Create the verified user only when all checks pass. Consume the link and direct the user to login.
5. Expired links show a way to request another while the registration remains open. If the originating browser has lost its management capability, offer a fresh registration request. Do not let an unauthenticated requester replace or revoke a working link belonging to another pending request. Rate-limit fresh requests and sends. Independent requests may coexist until completion or expiry, with uniqueness checked when creating the account. After the registration expires, the visitor can start again. A username suggestion is not reserved before account creation.

### Existing accounts

Explicitly activate the feature after deployment, configuration and tests. Activation records one durable UTC launch timestamp. Ordinary redeployments must preserve it and cannot restart the window. Before activation, keep the existing account behavior and do not start grace periods or delete accounts under this policy. Classify accounts using the activation boundary, including accounts created between deployment and activation.

Existing active accounts start their seven-day grace period on their first successful login or authenticated request within 30 days of launch. A user who starts just before the cutoff receives the full seven days. Accounts that never start within 30 days and accounts that fail to verify before their grace deadline are soft-deleted and cannot be recovered. The shared demo account is exempt and marked verified.

Release usernames and emails for accounts deleted by this verification policy so a later registration creates a new account. Preserve the existing uniqueness behavior for all other soft deletions, including voluntary deactivation after launch and accounts already deleted before this feature. Retain deleted records and their related data pending a future retention policy.

### Email and password changes

For an email change, verify the current password before sending a link to the proposed address. Keep the old email until the recipient explicitly confirms. Check availability again at confirmation and mark the new address verified. A pre-launch user can use this flow even if the old address is inaccessible.

An existing user can change their password using the current password during grace. Forgotten-password requests send a 20-minute link only to a verified current address. Return the same confirmation for unknown and ineligible addresses. The reset page asks for the new password twice. Opening a link alone must not change account data. Use the same 20-minute lifetime for current-email verification, with the grace deadline still enforced at confirmation.

Invalidate all outstanding password-reset tokens when a password changes, a reset completes or an email change is confirmed. At reset submission, check that the token still belongs to the account's currently verified email. A link sent before an email change cannot reset the password afterward.

Increase the account's session version after a password change, password reset or confirmed email change. Reject all sessions with an older version, including the current session, and direct the user to login. Accept versionless JWTs only if issued before activation, the account remains at the initial version, and the request arrives before launch plus 37 days. Normal JWT validation and expiry still apply independently. The 37-day cutoff covers the full 30-day start window plus seven days of grace.

## Implementation impact

### Data and migration

- Extend users with verification state, rollout classification or equivalent, grace deadline, deletion reason and session version. Classify existing active accounts explicitly. Preserve existing inactive accounts and protect the demo identity.
- Store launch metadata durably. Establish it once on explicit activation and allow the application and cleanup job to read the same value. Use UTC timestamps for comparisons.
- Add pending registrations and a token table. Store a hash of each random token with its purpose, target registration or user, intended email, expiry and consumption state. The original secret goes in the link. Verify purpose and association on submission, consume atomically, and revoke superseded links.
- Enforce uniqueness in PostgreSQL under concurrent submissions. Current unconditional username and email constraints also reserve values on soft-deleted rows. Adjust the constraints to release identifiers for verification-policy deletions while retaining the existing behavior for all other deletions, before and after launch. Recheck availability when completing registration or confirming an email change.
- Plan migration and rollback around existing rows and JWTs. A missing version claim maps to the initial version only within the compatibility rules above. Never reset a user's version on login. A suggested username is not reserved. PostgreSQL uniqueness decides concurrent submissions and the form offers another name if it is taken.

### API and authorization

Extend the auth blueprint and services for requesting, resending and correcting registration, completing registration, requesting and confirming email verification or change, and requesting and completing password resets. Keep the current response envelope and update OpenAPI and frontend types together. Use the existing password validation and hashing rules.

Require current-password proof for email change and normal authorization for profile actions. Use backend checks for every protected route, including existing JWTs. Check the dormant cutoff before starting grace and check the grace deadline before granting access. Reject deleted accounts and outdated session versions. Process overdue policy accounts during identifier availability checks so their identifiers can be released without waiting for cleanup.

Across all email flows, allow one send per normalized destination per minute and five per hour, and ten email-triggering requests per IP per 15 minutes. Keep limits configurable and store counters durably across app restarts. Recovery responses remain generic when the destination limit applies. Avoid logging tokens or credentials.

Use the existing JWT identity to load the account and compare the version claim with the database. Newly issued JWTs carry the current version. Account changes and token consumption must be safe under concurrent requests. Prevent stale email-change tokens from replacing an address after another change.

### Frontend

Add email entry, check-inbox, registration completion, email confirmation, reset request and reset completion views. Reuse BowlMix forms, buttons, dialogs and accessible feedback. Show loading, expired-link, invalid-link, conflict and delivery-failure states. Prevent repeated submissions while a request is pending.

Show a modal over the app with the approximate number of days remaining, rounded up, and the date of the server-provided deadline in the user's local time zone. Display the month, day and year without a time. The backend still enforces the exact timestamp. Users can close the modal or select Verify to open their profile. Show it again on the next login or new app session while verification is still required. Refresh the authenticated user through the existing auth Context after an email change or when the profile is revisited. A reload is an acceptable fallback for a separate tab. On session rejection, clear local authentication and return to login.

In the profile, place edit icons beside the username and email. The email form requires the current password. Show the **Verify your current email** text action below the address only when verification is required. Before activation, keep the existing Edit Profile form.

### Delivery and cleanup

Use a small backend email interface with a local test sender and Gmail API implementation. Authorize only `bowlmixapp@gmail.com` with the `gmail.send` scope and offline OAuth access. Store client credentials and refresh token in backend secrets. Users do not authorize Google access. Google testing-mode refresh tokens for this scope expire after seven days. Document reauthorization and make sending failures visible without exposing secrets or link tokens. Handle retries safely and retain the previous valid link when a replacement send is known to have failed. Google production OAuth configuration is outside this iteration.

Keep rollout inactive until sending is configured and tested. While the feature is active, monitor sending failures and renew testing authorization before it expires. Delivery and authorization outages do not pause or extend registration, link or grace deadlines. Make failures visible and allow retries within the existing deadlines and limits.

Add a GitHub Actions cleanup at 06:00 UTC daily with manual dispatch. Connect to Supabase using existing secret conventions. The job must safely rerun, expire pending registrations and soft-delete eligible accounts. Request-time checks enforce deadlines even if the job is delayed or fails. Keep the job independent of Render availability. Render sleeping does not change timestamps or extend links.

Update the backend and frontend READMEs, product and architecture docs, OpenAPI paths and schemas, environment setup instructions and deployment notes. Document the launch activation and cleanup procedure, including demo setup and OAuth renewal.

## Acceptance criteria and verification

| Observable outcome | Verification |
| --- | --- |
| A new visitor cannot access private BowlMix before completing email verification and registration. Successful completion creates one verified account and leads to login. | Backend integration tests and browser smoke check of registration. |
| A link expires after 20 minutes or at the earlier registration deadline. Resending invalidates the old link and preserves the 48-hour deadline. Closing the page does not pause it. | Backend tests with controlled timestamps and browser resend/expiry checks. |
| The suggested username starts at `bowlityourway000` and advances numerically until available. Users can edit it. Suggestions do not reserve names, and a concurrent collision prompts another choice. | Backend uniqueness tests and browser registration check. |
| Correcting a pending email invalidates the old link. Another browser cannot modify the pending request merely by knowing the email. Losing the management capability permits an independent restart without revoking a working link. A valid link can complete in a different browser. | Backend authorization tests and two-browser smoke check. |
| Duplicate email or username submissions cannot create conflicting accounts, including concurrent submissions. Invalid passwords and mismatched confirmations show useful feedback. | Backend constraint and validation tests, frontend form checks. |
| Existing users start grace once on login or an authenticated request, including an old valid session. A start just before day 30 gets seven full days. A late dormant account cannot start grace. | Backend boundary tests with controlled timestamps and existing JWTs. |
| Deploying before activation preserves current behavior. Activation records one UTC timestamp; repeating activation or deploying again cannot reset it. | Migration and activation tests before and after deployment and repeated activation. |
| Expired accounts lose access immediately, even before cleanup. Cleanup is repeatable and releases identifiers for policy deletions while preserving identifiers for non-policy deletions before and after launch. The demo remains exempt. | Backend tests plus a PostgreSQL migration and cleanup check. |
| Email changes require the current password, preserve the old address until confirmation and reject expired, reused or conflicting links. Current-email verification works during grace. | Backend tests and profile/confirmation browser checks. |
| Password recovery gives the same outward response for eligible and ineligible addresses. A valid reset changes the hash once and invalidates prior sessions. The current-password flow remains usable during grace. | Backend tests and browser reset/change checks. |
| Password changes, completed resets and confirmed email changes invalidate every outstanding reset link. A reset token for a previously verified address cannot be used after the address changes. | Backend tests with multiple outstanding links, including submission after each account change. |
| Password changes and confirmed email changes invalidate prior JWTs. Versionless tokens are accepted only when issued before activation for an initial-version account, before the 37-day cutoff and within ordinary JWT expiry. Deleted users cannot use old JWTs. | Backend tests covering protected endpoints, issue times, expiry, version increments and rollout boundaries. |
| Sending failures leave users able to retry within applicable limits. A known failed replacement leaves the previous valid link usable. Destination and IP limits apply across flows and survive restarts. Recovery responses remain generic and no secrets appear in logs. | Mocked sender and durable rate-limit tests, plus a controlled Gmail test when configured. |
| A Gmail outage or expired authorization does not pause or extend any deadline. Sending can resume after reauthorization within the original limits and deadlines. | Simulate delivery failure and advance the test clock across link, registration and grace deadlines. |
| Cleanup runs daily at 06:00 UTC and supports manual dispatch. Repeated runs are safe. Overdue identifiers become available on relevant checks even if cleanup has not run. | Workflow review and PostgreSQL cleanup and availability tests. |
| The reminder, forms and error states work on small screens and by keyboard. Session rejection clears the auth Context and local token. | Browser smoke checks, frontend type-check, lint and build. |
| The grace modal shows rounded-up days and the local deadline date without a time over the app. Closing it hides it for the current app session. Verify opens the profile. The modal returns on the next login or new app session and disappears after verification. | Browser smoke check across dismissal, profile navigation, login, reload or new app session, and verification. |

Run the existing backend unittest suite and frontend checks. Verify migrations and cleanup against PostgreSQL as well as isolated tests. Record checks that could not be run.

## Open questions

No product decisions remain open for this draft. Choose the exact activation command and storage details during implementation within the behavior above.
