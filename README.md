# RouteShare Admin Web

Two reviewers open the same driver's application. One approves it while the other is still reading the documents. What should happen when the second reviewer submits a rejection?

RouteShare's operations console has to answer that question across verification, support, finance and configuration. The browser presents evidence and a proposed action. The [Backend](https://github.com/RouteShare-SEP392/Backend) checks the administrator's authority and the current record before committing a decision. A conflict means the reviewer needs fresh evidence.

[Local setup](#local-setup) · [Request flow](#request-flow) · [Operational workflows](#operational-workflows) · [API contracts](#checking-the-api-contract) · [Troubleshooting](#troubleshooting)

## Local setup

Use Node.js 22, npm and a running RouteShare Backend. The web application uses Next.js App Router, TypeScript and Apollo Client. Its default development port is 3001.

```sh
npm ci
cp .env.example .env.local
```

Copy the file only on first setup. Configure the runtime before launching the development server.

| Setting | Interpretation |
| --- | --- |
| `BACKEND_GRAPHQL_URL` | Server-side GraphQL endpoint, default `http://localhost:3000/graphql`. Inside a container, use an address reachable from the Next.js process. |
| `NEXT_PUBLIC_GOONG_MAPTILES_KEY` | Public key for map tiles. Keep the server-side Directions and Places credentials out of the web bundle. |
| `NEXT_PUBLIC_API_MOCK` | Legacy configuration. [Runtime mode](src/lib/mock-mode.ts) resolves to off. This value cannot activate a demo login or substitute records. |

```sh
npm run dev
```

Open [the local login screen](http://localhost:3001/login) and sign in with an active administrator account issued for your environment. Use a development account and test records when exercising mutations. No database credentials belong in this repository's browser configuration.

## Request flow

```mermaid
sequenceDiagram
  participant U as Browser
  participant W as Next.js route handlers
  participant B as NestJS GraphQL
  U->>W: POST /api/auth/login
  W->>B: Authenticate credentials
  B-->>W: Access token, role and status
  W-->>U: Set HttpOnly session cookie
  U->>W: POST /api/graphql with cookie
  W->>B: Forward operation with Bearer token
  B-->>W: Authorized data or GraphQL errors
  W-->>U: Response or expired session
```

The route handlers form a **Backend for Frontend**. They translate browser session handling into the API's bearer-token contract.

- [Login](src/app/api/auth/login/route.ts) checks for an active `ADMIN` before setting an HttpOnly, SameSite=Lax cookie. Production enables the Secure flag.
- The [GraphQL gateway](src/app/api/graphql/route.ts) reads the cookie, rejects missing or legacy mock sessions, attaches the bearer token and uses `cache: "no-store"` for the upstream request. Backend must still authorize each resource and mutation.
- [Apollo setup](src/lib/apollo.tsx) uses an in-memory cache. A 401 triggers a full navigation to login, clearing the previous page's in-memory state. A cached list can still become stale while a user reads it.
- The [logout handler](src/app/api/auth/logout/route.ts) closes the browser session. Avoid storing raw tokens in client state, logs or support screenshots.

**Two caches, two purposes.** Disabling Next.js response caching prevents reuse of a private upstream response across requests. Apollo can still serve data within the current browser session. A reviewer making an irreversible decision needs the latest authorized detail.

## Operational workflows

| Area | What an operator can investigate | Important distinction |
| --- | --- | --- |
| Users and vehicles | Account state, ownership, verification details and conduct history | An account and a driver profile have separate eligibility rules. |
| Verification | Pending driver and vehicle submissions, documents and review outcomes | A badge count cannot establish that a selected submission is still pending. |
| Trips and bookings | Published route, passenger interval, booking status and saved journey events | Offered seats and remaining capacity on a segment answer different questions. |
| Recurring trips | Template history, change evidence and dated occurrences | Editing a template and changing a published trip have different scopes. |
| Support | Case ownership, classification, evidence and resolution | A cancellation alone does not establish responsibility. |
| Finance | Finalized fares, confirmed receipts, fee balances and top-up reconciliation | A passenger payment and a driver fee payment have different ledgers. |
| AI usage | ViLao request history and VND cost for the key configured in Backend | Figures cover that consumer key only and need the Backend `adminVilaoUsage` query. |
| Settings | Typed policy values and proposed changes | A new policy should not rewrite a previously finalized charge. |

The [coverage inventory](docs/admin-coverage.md), [module registry](src/lib/admin-modules.ts) and [workflow audit](docs/workflow-audit.md) help distinguish available operations from proposed screens. A navigation entry alone is insufficient evidence of a working write path.

### 1. Reviewing a submission without exposing the entire queue

The [driver review screen](src/app/%28dashboard%29/verifications/drivers/view.tsx) loads a queue and requests the selected detail separately. It skips the detail operation until there is a selection. The review action checks the selected identity against the active record. This avoids carrying one person's decision dialog onto another person's documents.

When two reviewers act on the same record, a stale decision can return a conflict. Reload the current state before making another decision. The server-side check protects against a second browser even when both users saw an enabled button.

Use [the document viewer](src/components/verification-document-viewer.tsx) for authorized inspection. Treat signed media URLs as temporary access credentials. Do not paste them into issue trackers or export them into public reports.

### 2. Updating policy with optimistic concurrency

The [settings screen](src/app/%28dashboard%29/settings/view.tsx) separates the loaded snapshot, editable draft and pending changes. It validates values with the [settings catalog](src/lib/settings-catalog.ts) and sends only changed fields together with their expected previous values.

Consider an illustrative pickup surcharge edit. The amounts below are examples rather than deployment defaults.

| Step | Reviewer A | Reviewer B |
| --- | --- | --- |
| Read | Sees 2,000 VND | Sees 2,000 VND |
| Edit | Saves 2,500 VND | Drafts 3,000 VND |
| Confirm | Receives the updated snapshot | Submits an expected value of 2,000 VND |
| Reconcile | Continues with 2,500 VND | Reloads after a stale-value conflict and reviews the current policy |

This is a **compare-and-set** approach. Sending only the intended changes also avoids replacing unrelated settings with old form values. A lost response leaves the result uncertain. The UI blocks another save until the administrator reloads and reconciles the persisted values.

See the [Backend settings catalog](https://github.com/RouteShare-SEP392/Backend/blob/main/docs/system-settings-catalog.md) for validation, defaults and policy ownership.

### 3. Reconstructing a trip

A driver published A → B → C. A passenger booked B → C. A support case asks why their distance differs from the driver's.

1. Identify the dated trip and booking, then compare the passenger's accepted endpoints with the full driver itinerary.
2. Inspect scheduled times separately from recorded boarding and alighting. A planned stop time cannot prove a passenger was onboard.
3. Compare the finalized booking charge with the payment record and collection status.
4. Check relevant change or support evidence before drawing a conclusion.

The [saved-route decoder](src/lib/saved-route.ts) reads persisted precision-5 geometry and validates coordinate bounds. Missing or malformed geometry stays unavailable. Calling Directions today could produce a different road alignment and misrepresent the historical trip. The historical view does not need live passenger GPS or boarding codes.

### 4. Reconciling money

Read the records in order. An estimate explains what the passenger reviewed. A finalized fare establishes an obligation. A receipt establishes collection. The driver fee account records a separate obligation to the platform.

For a driver top-up, confirm the actual bank receipt before recording credit. Keep adjustments attributable and review their ledger evidence. A provider accepting a request does not establish the final bank result. Consult the [payout notes](docs/driver-payouts.md) before treating any preview as executable settlement.

## Checking the API contract

```sh
npm run typecheck
npm run lint
npm run check:contracts
npm run build
```

The [contract checker](scripts/check-api-contracts.mjs) extracts GraphQL operations and validates them against `../Backend/src/schema.gql` by default. With a different checkout layout, supply the schema explicitly.

```sh
npm run check:contracts -- /path/to/Backend/src/schema.gql
```

After a build, `npm run start` serves the standalone production output on port 3001. Set `PORT` to override it.

This static check can catch a removed field or incompatible argument type without executing a mutation. It cannot establish runtime permissions, database migration status or the correctness of an audit entry.

For a release involving new fields, validate against the target Backend schema, release the compatible Backend first, then deploy Admin Web. Use the [deployment guide](deploy/README.md) for container publishing, SSM and rollback.

## Adding an administrative operation

Start from an operator question such as “Which record proves this charge was collected?” Identify the persisted source and the permission required to read it. Then define the smallest queue projection and load sensitive details on selection. Keep the view useful when a record has no receipt.

For a write, document the allowed prior state, actor, audit evidence and behavior after a timeout. Add the GraphQL document and run the contract check. Exercise the same decision from two sessions before treating a disabled submit button as adequate concurrency protection.

## Troubleshooting

| Symptom | Check first |
| --- | --- |
| Login rejected with 403 | Confirm both the role and active account status in the intended environment. |
| Dashboard returns to login | Check session expiry, cookie transport and Backend authentication. Production Secure cookies require HTTPS. |
| Gateway returns 502 | Check the URL from the Next.js runtime and confirm the upstream response is valid GraphQL JSON. |
| Save reports a conflict or unknown result | Reload the authoritative record, compare it with the draft and review audit evidence before retrying. |
| Historical map is empty | Distinguish a tile configuration problem from unavailable saved geometry. |

**Review checklist.** Test two concurrent reviewers, an expired session, an empty queue and a failed detail request. Verify that the UI never reports success for an unconfirmed mutation and that a previous selection's private evidence disappears when the active record changes.
