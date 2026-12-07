# Admin operations coverage

The admin website uses the authenticated GraphQL proxy. Backend guards enforce ADMIN access. Missing evidence remains visibly unavailable and read-only records have no simulated action controls.

| Area | Operator contract |
| --- | --- |
| Overview and users | Backend aggregates and paginated account reads. Signup buckets use Vietnam calendar days. |
| Verification | Pending driver and vehicle queues filter and paginate on the server. The menu uses count-only queries. Load protected documents after selecting a record. Decisions lock the pending document and persist related state in the same transaction. The separate vehicle directory links to read-only review and trip records. |
| Trips and bookings | Saved itinerary, published seats, scheduled milestones, recorded arrival and verified boarding/alighting. Booking status, finalized fare and receipt are independent. Historical maps use saved geometry and never expose live GPS. |
| Recurring and trip changes | Paginated template, enrollment, publication, task and trip-change evidence. A provider accepting push is separate from the recipient reading the inbox. |
| Support and conduct | Support case queue, assignment, classification, evidence and resolution. A photo-link failure does not prevent the assigned admin from reading or handling the case. Conversation reports from bookings and recurring enrollments have an atomic claim and a single published inbox response. Only the assignee saves evidence or resolves the report. Keep private notes out of notifications. Admins create, edit, deactivate and reactivate rules within existing topics. Rule codes and roles are fixed and obsolete versions cannot authorize deductions. Conduct decisions use shared topics with role-specific codes and a required reason. User profiles show the monthly balance per role and all-time decisions, including reversals. Legacy driver violations remain read-only. There is no separate conduct appeal queue. |
| Finance | Read-only finalized fares and receipt confirmations. The separate driver fee wallet supports audited adjustments, manual top-up reconciliation and reports. Wallet activation is unavailable until the Backend allows it and the receiving account is configured. Withdrawals, payout execution and provider integrations are deferred. |
| Reviews and notifications | Read-only review and inbox evidence. Push state is projected from the outbox without device tokens or provider credentials. |
| Settings and audit | Settings changes use the typed catalog. The web sends the displayed values for conflict detection. Log effective value changes transactionally. The unified audit includes persisted KYC decisions, admin support events, conversation claims and results, rule revisions, conduct decisions and recorded settings changes. Historical settings evidence begins with the audit writer. |

## Release dependency

Apply ManageConductRules1795161636000 and HandleConversationReports1795161637000 before the upgraded API, then release the admin web client.

Apply Backend migration `1795161611000-CreateAdminSettingChanges.ts` before deploying the settings writer and customized audit reader. Deploy Backend contracts before the matching web version. For browser acceptance use a disposable PostgreSQL/PostGIS database and local Redis. KYC media requires configured, authorized private storage, and map tiles require the public Goong map-tiles key.

For a parallel local QA build on Windows, set `ROUTESHARE_QA_BUILD=1` to build into `.next-qa` rather than overwriting an active `.next/standalone` server. Point the QA server at the local QA Backend and use a separate port. Exercise case submission and resolution, KYC decisions and wallet reconciliation only with authorized test records.
