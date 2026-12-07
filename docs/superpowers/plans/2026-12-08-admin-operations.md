# Admin operations review and delivery plan

Baseline admin e97e95c and backend 5801a1e. Static review of routes, GraphQL documents and write boundaries. No production writes or browser acceptance implied.

| Surface | Evidence and decision |
| --- | --- |
| Login, overview, coverage | Check session guards and read summaries. Coverage is documentation, never permission. |
| Driver and vehicle verification | Keep server pagination, on-demand private documents and existing review mutations. Exercise simultaneous reviewers and stale decisions before release. |
| Users and vehicles | Inspect owner and role balances. Correct conduct via reversal. No direct balance editor or KYC overwrite. |
| Trips, journey history, recurring changes | Preserve saved geometry and read-only timelines. No live GPS, BOARD code or retrospective trip editing. |
| Bookings, reviews, notifications and audit | OperationalRecords queries adminOperationalRecords. Keep inspection separate from enforcement. Audit coverage is partial, including only latest verification decisions. |
| Payments, payouts and driver fees | Reconcile recorded evidence. Keep bank confirmation, adjustments and legacy transfers in their authorized workflows. No manual payout success. |
| Settings | Keep typed settings with expected values. Validate conflicting edits. |
| Conduct | Important. violations/view.tsx:39 and conduct.resolver.ts:18 serve a static catalog. Persist versioned rules, seed existing codes, audit changes and lock the applicable revision during deductions. Test stale saves, disabled codes, history and reversals. |
| Support | Important. support-cases/workspace.tsx:706 publishes immediately. Preview only public text, show actor history and expose claim guidance. Test wrong assignee and duplicate submissions. |
| Conversation reports | Important. conversation-reports.tsx:17 only saves evidence. Add guarded claim and resolution, private note, atomic inbox delivery and status visibility. Test concurrent claim, non-owner, replay and privacy. |

## Merge order

1. Apply additive migrations before backend writers. Verify seeded rules and existing unclaimed reports on a disposable PostgreSQL instance. Deploy backend before admin.
2. Enable rule editing and revision checks in both deduction forms. Confirm a stale form cannot silently apply new points.
3. Verify two independent admin sessions and one reporter. Claim, inspect evidence, publish, refresh and check the reporter inbox. Never expose private notes or infer a penalty.
4. Roll back the UI first if needed. Preserve rule revisions, outcomes and inbox rows. Do not run destructive down migrations on live data.
