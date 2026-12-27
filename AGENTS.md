<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## RouteShare trip operations

- Keep driver fee balances separate from passenger payments and payouts. Confirm top-ups only against actual bank receipts; use audited ledger entries for adjustments and make publication mode explicit.
- Group conduct codes under shared topics and show the role-specific monthly balance separately from all-time decisions in the user profile.
- Use the existing system setting to manage the percentage for newly published trips; do not add a second rate to wallet policy.

- Trip-detail maps use Goong with the public Map tiles key and persisted route geometry only. Never expose the server Places/Direction key, reroute missing historical geometry, or add admin live GPS access implicitly. Consult docs/workflow-audit.md for current workflow gaps; mock decisions must never masquerade as writes to live entities.

- Admin scope covers mobile operations; consult docs/admin-coverage.md and src/lib/admin-modules.ts for audited coverage and gaps. Do not equate a navigation entry or design-only screen with a working backend integration. Historical journey evidence is read-only; do not expose BOARD codes, tracking access, secrets or manual financial success overrides.

- Admin financial operations are read-only. Use persisted finalized fares, receipt confirmations and platform fees. Driver withdrawals, payout execution and provider integration are deferred.
- In wallet reconciliation, use the shared RouteShare transaction code and label payOS references separately. Label the available balance as current and show refunds only on journal-backed evidence.
- Vehicle review history, vehicle trips and terminal trip records are read-only. Show expiry reasons only from recorded evidence, without inferring whether someone drove outside the app.
- Admin verification queues use server pagination and count-only navigation badges. Load private documents on selection. Persist verification decisions and related state atomically, and reject stale decisions. Record effective system setting changes in the same transaction as the update.

- Consult ../ROUTESHARE_MASTER_CONTEXT.md for recurring publication and trip-change policy. Driver/passenger flows are native mobile; this app provides ADMIN-only post-action oversight and typed policy configuration.
- Recurring and change audit panels use real backend APIs, cursor pagination and read-only evidence. Keep mocked proposed admin actions separate. Provider acceptance is not device delivery or reading; edits/cancellations do not automatically establish fault.

- Recurring template change history is read-only and cursor-paginated through `adminRecurringTemplateChanges`; show persisted before/after revisions without inferring fault.

- Post-trip support follows existing mobile and admin UI patterns. Keep mobile intake compact and accessible, and give admins a filterable queue and case details with the evidence and handling history needed to resolve reports.
- Show private report photos only through signed case-detail URLs issued to the assigned administrator.
- Require explicit target, rule and reason confirmation before recording a linked case deduction; publishing a support response does not deduct points.

- In Admin Finance, RouteShare revenue is the platform fee actually collected. Show passenger payments, driver earnings, outstanding platform fees, and wallet deposits and withdrawals as separate amounts. Use recorded financial evidence and count each collected fee once.

- Admin Finance shows a posting-date overview in Vietnam time and a departure-date trip report with expandable, paginated booking details. Omit overview periods with no receipts or collected fees while retaining the end-of-period outstanding amount. Keep missing values distinct from known zero values. Show wallet cash movements and payout reconciliation separately.

- Admins manage conduct rules by creating, editing, deactivating and reactivating codes. Preserve historical decisions and correct points only by a reasoned reversal. Conversation reports use a single admin claim, private handling notes and a published result in the reporter's inbox. Keep enforcement separate.

- Only the default search radius, pickup time window, best-match radius and trip result limit are editable matching settings. Keep technical limits in Backend/src/core/route-matching.config.ts, including the 5 km ceiling.

## Planned meeting choices and stop handling

- Admin controls meetingStopSuggestionLimit (integer 1–6, default 3) in system_settings under trip.search_meeting_stop_suggestion_limit. It limits initial suggestions per end only.
