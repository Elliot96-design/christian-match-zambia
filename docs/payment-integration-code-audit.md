# Faithful Hearts Payment Integration Code Audit

Date: 2026-12-03
Scope: Documentation and isolation audit only. No application code, database records, secrets, routes, or payment behavior were changed.

## Executive summary

The payment implementation is currently a local/manual payment workflow, not a genuine provider integration. The codebase has no ZynlePay client, no `MomoDeposit` or `CardDeposit` request, no Payment Status request, and no ZynlePay webhook/callback route.

The main payment surfaces are isolated enough to replace additively, but they are not yet safe for production payments. The most serious issue is that authenticated users can call `payment.confirm` or `payment.confirmPremium` and receive completed entitlements without any provider verification. The Premium UI also submits raw card details into browser state and then uses the same local confirmation path; the card fields are not sent to Faithful Hearts, but the screen is misleading because it presents an incomplete charging workflow.

The current code passes TypeScript validation (`pnpm check`), but that does not establish payment correctness or provider readiness.

## Architecture and payment integration boundaries

| Boundary | Current location | Responsibility | Audit result |
|---|---|---|---|
| Frontend chat checkout | `client/src/components/PaymentModal.tsx` | Select provider, collect phone/card fields, initiate and confirm | Local confirmation; no provider redirect/status polling |
| Frontend Premium checkout | `client/src/components/PremiumCheckoutModal.tsx` | Select plan/provider, collect phone/card fields, initiate and confirm | Local/manual flow; no hosted CardDeposit redirect |
| Public payment contract | `server/routers.ts` `payment` router | `initiate`, `confirm`, `initiatePremium`, `confirmPremium` | Provider-free; confirmation grants access directly |
| Payment persistence | `drizzle/schema.ts` `chatUnlocks` / `chat_unlocks` | Pending/completed payment rows | Reused for two products with `targetId = 0` sentinel for Premium |
| Payment DB helpers | `server/db.ts` | Insert, lookup, complete, admin listing | No provider IDs, status verification, idempotency, transaction, or callback state |
| Entitlement persistence | `users.isPremium`, `premiumSince`, `premiumExpiresAt`; completed chat rows | Grant Premium or chat access | Not transactionally coupled to verified payment |
| Admin finance | `server/routers.ts`, Finance admin UI | List and approve pending local payments | Manual approval can grant access without provider verification |
| Expiry task | `server/_core/index.ts` and `server/db.ts` | Remind/downgrade expired Premium | Separate from payment verification; renewal behavior is not implemented in the payment path |
| Provider configuration | `server/_core/env.ts` | Backend environment contract | No ZynlePay variables exist |
| HTTP callback boundary | `server/_core/index.ts` | Express route registration | No payment webhook/callback routes exist |

## Backend integration points

### `server/routers.ts:639-715`

The `payment` router exposes four procedures:

- `payment.initiatePremium`
- `payment.confirmPremium`
- `payment.initiate`
- `payment.confirm`

`initiatePremium` validates the provider enum and restricts mobile money to Zambia, but it only inserts a pending local row. It currently charges K75 for the one-month plan and K360 for the three-month option, despite the current inherited task requirement being K99 for 30 days. It also rejects an already-premium user instead of implementing renewal extension.

`initiate` validates the provider enum, restricts mobile money to Zambia, checks for an existing unlock, validates the target user, inserts a K35 pending row, and creates a chat-request notification. It does not call a payment provider or validate a provider transaction.

`confirmPremium` is a high-severity insecure confirmation path. It accepts a `paymentId` and optional `mockReference`, finds the local row, creates `PREM-*` when no reference is supplied, marks the row completed, and calls `setUserPremium`. No provider response, callback, status lookup, amount, currency, merchant, or transaction ID is checked.

`confirm` has the same high-severity issue. It accepts a `paymentId` and optional `mockReference`, creates `CHAT-*` when absent, marks the row completed, and returns success. It does not contact any provider.

The imported `nanoid` dependency is used to generate local references. These are internal-looking identifiers, not ZynlePay references.

### Admin fulfillment path

`server/routers.ts:918-932` exposes `admin.getPendingManualPayments` and `admin.approveManualPayment`. The approval procedure creates a `MAN-*` reference, marks the local payment completed, and grants Premium when `targetId === 0`.

This is a legitimate manual-review pattern only if explicitly retained as a separate, clearly labeled offline/manual payment product. It must not be used as a substitute for ZynlePay verification, and it should not share a generic success state with provider-verified transactions.

### Direct Premium bypass

`server/routers.ts:415-423` contains `profile.upgradeToPremium`, which accepts `{ confirm: true }` and calls `setUserPremium` directly. This is an entitlement bypass unless it is intentionally restricted to a separately authorized admin-only workflow. It is not connected to a payment provider.

## Persistence and schema findings

### `drizzle/schema.ts:109-119`

All payments use `chatUnlocks`:

- `payerId`
- `targetId`
- `status`: `pending`, `completed`, `failed`
- `amount`
- `provider`: `mtn`, `airtel`, `zamtel`, `visa`, `mock`
- `reference`
- `createdAt`

Premium payments use `targetId = 0` as a sentinel. This makes product type implicit rather than explicit and makes provider reconciliation, reporting, and idempotent fulfillment difficult.

Missing provider/payment fields include:

- product type and plan duration
- currency
- immutable internal reference with a uniqueness constraint
- provider reference number
- provider transaction ID
- operator reference
- redirect URL and return state
- provider response/status code
- callback receipt and acknowledgement state
- verification timestamp and verification outcome
- fulfillment timestamp/state
- failure/cancellation/refund state
- idempotency or callback replay key
- expected amount and verified amount
- raw provider payload storage with sensitive-field redaction

The schema contains a `mock` provider value and defaults new rows to `mock`. This is a clear stub marker and must be removed or isolated from any production payment path before genuine payments are enabled. Existing records must be preserved during any future migration.

### Migration history

- `drizzle/0001_petite_jean_grey.sql` created the original `chat_unlocks` table.
- `drizzle/0005_thick_thunderbolt.sql` changed the default/amount history to K20.
- `drizzle/0017_fine_katie_power.sql` changed the amount default to K35 and added Visa to the provider enum.
- `drizzle/0019_outstanding_siren.sql` added Zamtel to the provider enum.

No migration adds a ZynlePay transaction table, provider identifiers, callback state, or uniqueness protection.

## Frontend integration points and stubs

### `client/src/components/PaymentModal.tsx`

The modal supports provider selection and calls:

1. `trpc.payment.initiate`
2. a fixed two-second delay
3. `trpc.payment.confirm`
4. local success UI

This is not provider confirmation. The fixed delay does not poll, verify, or receive a callback.

For `visa`, the modal collects card number, expiry, and CVC into React state. It does not send them to the backend, but it also does not redirect to a documented provider-hosted checkout. Its notice says to connect a PCI-compliant gateway before charging live cards, confirming this is an incomplete stub.

The success copy says the chat is permanently unlocked immediately after the local confirmation call. This must change to pending/redirect/verified states once a real provider flow exists.

### `client/src/components/PremiumCheckoutModal.tsx`

The Premium modal calls `initiatePremium` and `confirmPremium`. Mobile Money displays a mixture of manual receiving instructions and a claimed payment-prompt flow. MTN and Airtel include hardcoded receiving numbers in frontend source; this is not a ZynlePay API integration and should not be used as provider configuration.

The Visa path collects card number, expiry, and CVC in browser state, then calls `initiatePremium` without sending those values. It does not use the documented ZynlePay hosted redirect URL. The UI then offers `I've Paid — Activate Premium`, which invokes the unverified local confirmation path.

The component displays a three-month option and K75/K120 pricing. That conflicts with the current explicit integration requirement of K99 for 30 days and should be resolved before implementation. No automatic recurring deduction is implemented, which is appropriate unless explicitly supported and authorized by ZynlePay.

### Other UI callers

The checkout modals are invoked from:

- `client/src/pages/Browse.tsx`
- `client/src/pages/DiscoverTab.tsx`
- `client/src/pages/HomeTab.tsx`
- `client/src/pages/MessagesTab.tsx`
- `client/src/pages/ProfileView.tsx`

Pricing constants are centralized in `client/src/lib/pricing.ts`, but displayed copy also exists in multiple pages and `ManagePlanModal.tsx`. A future integration should keep product pricing server-authoritative and use the shared constants only for presentation.

### Admin UI

`client/src/pages/admin/FinanceAdmin.tsx` calls `admin.approveManualPayment`. It should remain isolated from provider-verified payment fulfillment or be removed/renamed when genuine provider processing replaces manual payment review.

## Provider and HTTP findings

A repository-wide search found no:

- ZynlePay base URL
- Merchant Code, API ID, or API Key environment variable
- `CardDeposit` client
- `MomoDeposit` client
- Payment Status client
- `/api/webhooks/zynlepay/card`
- `/api/webhooks/zynlepay/mobile-money`
- callback signature verification
- provider request logging/redaction layer
- hosted checkout redirect handling
- payment status polling endpoint

`server/_core/index.ts` registers Express JSON parsing, social-auth routes, tRPC, and the Premium expiry task. It has no payment callback routes.

`server/_core/env.ts` contains database, JWT, app URL, SMTP, and Turnstile settings only. No ZynlePay secrets or sandbox/production provider configuration exists.

`package.json` contains no ZynlePay, Stripe, or other payment SDK dependency. Axios is present but is not evidence of a provider integration and is not used for ZynlePay.

## Tests and test isolation

`server/features.test.ts:118-181` tests local behavior only:

- pending local payment insertion
- Zambia/provider validation
- duplicate local unlock prevention
- local confirmation using `mockReference: "TEST-REF"`

There are no genuine provider tests, callback tests, Payment Status tests, signature tests, amount/currency mismatch tests, idempotency tests, redirect tests, or sandbox tests. The use of `mockReference` is intentionally isolated to tests but confirms that the current contract is a local mock/manual flow.

## Severity matrix

| Severity | Finding | Location | Required treatment |
|---|---|---|---|
| Critical | User confirmation directly grants chat access without provider verification | `server/routers.ts:704-714` | Disable/replace with verified fulfillment before genuine payments |
| Critical | User confirmation directly grants Premium without provider verification | `server/routers.ts:656-667` | Disable/replace with verified fulfillment |
| Critical | Direct `upgradeToPremium` bypass accepts a confirmation literal | `server/routers.ts:415-423` | Restrict to explicit admin entitlement workflow or remove from customer payment path |
| High | Admin manual approval grants access without provider verification | `server/routers.ts:918-932` | Keep separate as offline/manual only, or replace with verified workflow |
| High | No callback routes or Payment Status verification | `server/_core/index.ts` | Requires missing ZynlePay contract before implementation |
| High | No idempotent fulfillment or database transaction | `server/db.ts`, `server/routers.ts` | Add atomic verified fulfillment and uniqueness constraints |
| High | Card UI suggests secure payment but does not use hosted checkout | Both checkout modals | Replace card fields with provider-hosted redirect only |
| High | Manual MTN/Airtel receiving numbers in frontend | `PremiumCheckoutModal.tsx:40-57` | Remove from provider integration; keep only if separately approved as offline manual payment configuration |
| Medium | Premium and chat payments share one table with `targetId = 0` sentinel | `schema.ts:109-119`, `db.ts:483-499` | Add explicit product/payment fields or additive payment table |
| Medium | Provider enum defaults to `mock` | `schema.ts:114-117`, migration `0019` | Remove from new production records while preserving history |
| Medium | Current prices are K75/K120 plus a three-month plan | `routers.ts`, `pricing.ts`, Premium modal | Align with the latest explicit K99/30-day requirement before implementation |
| Medium | Premium expiry helper starts from current time and does not implement renewal extension | `db.ts:1473-1483` | Implement verified-payment-time and active-expiry extension rules |
| Low | No provider integration documentation tied to source locations | `docs/` | This audit adds the missing code-level map |

## Isolation assessment

The payment code is functionally concentrated and can be isolated behind a future provider adapter without replacing authentication, profiles, conversations, or the existing database. The safest future boundaries are:

- `server/payments/` for provider-neutral payment orchestration and verified fulfillment
- `server/payments/zynlepay/` for documented Card and Mobile Money adapters
- explicit Express webhook routes registered separately from tRPC
- a new additive payment transaction/audit model, with legacy `chat_unlocks` retained for historical records
- checkout UI states driven only by backend transaction status and provider redirect URL

No provider-specific code should be placed in browser source, `shared/` secrets, pricing display code, or generic admin approval logic.

## Audit conclusion

The existing stubs are now documented and their locations are clear, but they are not production-ready payment integrations. No ZynlePay communication can be claimed. The codebase is ready for an additive implementation only after ZynlePay supplies the missing Payment Status contract, exact operation paths, callback authentication requirements, and merchant-enabled payment methods.

Validation performed:

- Repository-wide payment/provider search completed.
- Relevant router, database, schema, migration, UI, environment, server-route, pricing, admin, and test files inspected.
- `pnpm check` passed.
- No provider request was sent.
- No sandbox transaction was executed.
- No live payment was enabled.
- No application code or database data was modified by this audit.
