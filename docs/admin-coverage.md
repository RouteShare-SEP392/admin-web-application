# Admin operations coverage

The admin website uses the authenticated GraphQL proxy. Backend guards enforce ADMIN access. Missing evidence remains visibly unavailable and read-only records have no simulated action controls.

| Area | Operator contract |
| --- | --- |
| Overview and users | Backend aggregates and paginated account reads. Signup buckets use Vietnam calendar days. |
| Verification | Pending driver and vehicle queues filter and paginate on the server. The menu uses count-only queries. Load protected documents after selecting a record. Decisions lock the pending document and persist related state in the same transaction. |
| Trips and bookings | Saved itinerary, published seats, scheduled milestones, recorded arrival and verified boarding/alighting. Booking status, finalized fare and receipt are independent. Historical maps use saved geometry and never expose live GPS. |
| Recurring and trip changes | Paginated template, enrollment, publication, task and trip-change evidence. A provider accepting push is separate from the recipient reading the inbox. |
| Support and conduct | Support case queue, assignment, classification, evidence and resolution. Conduct views retain policy and recorded history. |
| Finance | Read-only finalized fares, receipt confirmations and platform fees. Withdrawals, payout execution and provider integrations are deferred. |
| Reviews and notifications | Read-only review and inbox evidence. Push state is projected from the outbox without device tokens or provider credentials. |
| Settings and audit | Settings changes use the typed catalog. The web sends the displayed values for conflict detection. Log effective value changes transactionally. The unified audit includes persisted KYC decisions, admin support events, conduct decisions and recorded settings changes. Historical settings evidence begins with the audit writer. |

## Release dependency

Apply Backend migration `1795161611000-CreateAdminSettingChanges.ts` before deploying the settings writer and customized audit reader. Deploy Backend contracts before the matching web version. For browser acceptance use a disposable PostgreSQL/PostGIS database and local Redis. KYC media requires configured, authorized private storage, and map tiles require the public Goong map-tiles key.
