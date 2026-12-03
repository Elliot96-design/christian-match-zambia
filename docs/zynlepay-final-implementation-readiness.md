# Faithful Hearts — Final ZynlePay Implementation-Readiness Audit

Date: 2026-12-03
Scope: Final readiness review for ZynlePay Mobile Money and Card Payments. No application code, production database, user records, secrets, routes, or payment behavior were modified.

## Executive decision

Neither Mobile Money nor Card Payments is operational in Faithful Hearts today. The supplied PDFs document deposit initialization and callback examples, but they do not provide enough information to implement secure, independently verified fulfillment.

The existing Faithful Hearts payment screens and procedures are local/manual stubs. They do not communicate with ZynlePay. In particular, the current confirmation procedures can grant chat or Premium access without a provider transaction. They must not be used for genuine payments.

No sandbox transaction has been executed. No live payment has been enabled or published.

## 1. Documentation reviewed

Reviewed documents:

- `/home/ubuntu/upload/zenleypay.pdf` — Mobile Money Deposit API
- `/home/ubuntu/upload/card1.pdf` — Card Deposit API, first part
- `/home/ubuntu/upload/card2.pdf` — Card Deposit API, second part
- Existing combined analysis: `docs/zynlepay-combined-api-report.md`
- Existing code audit: `docs/payment-integration-code-audit.md`

## 2. Documented endpoints and environments

The documents identify these base URLs:

- Sandbox: `https://sandbox.zynlepay.com/zynlepay/jsonapi/`
- Production: `https://payments.zynlepay.com/zynlepay/jsonapi/`

The documented operations are:

- `POST MomoDeposit` for Mobile Money
- `POST CardDeposit` for Card Payments

The PDFs display the operation names and base URL pattern, but do not expose an unambiguous complete path suffix beyond those operation names. The application must not guess whether the final request URL is the bare base URL, `/MomoDeposit`, `/CardDeposit`, or another provider-specific path. ZynlePay must confirm the exact request URLs or provide an authenticated API client/export.

The documents show JSON request headers:

```http
Content-Type: application/json
Accept: */*
```

## 3. Mobile Money documented contract

### Authentication envelope

The Mobile Money example uses:

```json
{
  "auth": {
    "merchant_id": "...",
    "api_id": "...",
    "api_key": "...",
    "channel": "momo"
  },
  "data": {
    "method": "runBillPayment",
    "sender_id": "...",
    "reference_no": "...",
    "amount": 1000
  }
}
```

Required provider credentials are Merchant Code/merchant ID, API ID, and API Key. They must remain backend-only and must never be exposed through Vite variables, browser JavaScript, database payment history, logs, or callback responses.

### Documented Mobile Money request fields

The documented fields are:

- `auth.merchant_id`
- `auth.api_id`
- `auth.api_key`
- `auth.channel`, shown as `momo`
- `data.method`, shown as `runBillPayment`
- `data.sender_id`, the customer mobile-money number/identifier
- `data.reference_no`, the merchant transaction reference
- `data.amount`

The supplied Mobile Money document does not establish a separate currency field in the shown request. Faithful Hearts must therefore not invent one or assume that a client-provided currency can be trusted.

### Documented initial response fields

The Mobile Money initial response shows:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `sender_id`
- `operator`
- `transaction_date`

No `redirect_url` is shown for Mobile Money.

### Documented callback fields and acknowledgement

The callback structure shown for the provider includes:

- `isAcknowledged`
- `amount`
- `phone`
- `operator`
- `response_code`
- `response_description`
- `operator_reference`
- `reference_no`
- `transaction_date`
- `transaction_status`
- `merchant_callback_url`
- `transaction_result.code`
- `transaction_result.message`

The documented acknowledgement is:

```json
{
  "response_code": "130",
  "reference_no": "..."
}
```

The document does not specify callback signatures, HMAC/shared-secret headers, IP allowlists, canonical signing, retry rules, or replay semantics.

## 4. Card documented contract

### Authentication envelope

The Card example uses:

```json
{
  "auth": {
    "merchant_id": "...",
    "api_id": "...",
    "api_key": "...",
    "channel": "card"
  },
  "data": {
    "method": "runTranAuthCapture",
    "reference_no": "...",
    "amount": "1",
    "description": "...",
    "first_name": "...",
    "last_name": "...",
    "address": "...",
    "email": "...",
    "phone": "...",
    "city": "...",
    "state": "...",
    "currency": "...",
    "zip_code": "...",
    "country": "..."
  }
}
```

The Card request requires the same credential fields with `channel: "card"`.

### Documented Card request fields

The parameter table identifies these required fields:

- Authentication: `api_key`, `api_id`, `merchant_id`, `channel`
- Transaction: `description`, `reference_no`, `amount`, `method`
- Customer/address: `first_name`, `last_name`, `address`, `email`, `phone`, `city`, `state`, `currency`, `zip_code`, `country`

The Card document contains an unresolved type conflict:

- The table labels `method` as an integer, while the code sample uses the string `runTranAuthCapture`.
- The table labels `amount` as an integer, while the code sample shows a quoted amount.

This must be clarified by ZynlePay or established through an authorized sandbox contract test. Faithful Hearts must not silently guess.

The Card PDF example indicates currency and country codes, with examples consistent with `ZMW` and `ZMB`, but provider-approved values must be used server-side.

### Documented Card initialization response

The initial response fields are:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `redirect_url`
- `amount`
- `transaction_date`

The example uses `response_code: "120"` and `response_description: "Redirect"`. The `redirect_url` points to a ZynlePay-hosted OTP/card-verification page. The example contains a localhost-style URL, which is documentation/sample behavior only and cannot be used in production.

Faithful Hearts must never collect or store card number, CVV, or OTP. The customer must complete card verification on the provider-hosted page.

### Documented Card callback and acknowledgement

The Card callback fields shown are the same callback structure listed above, including `transaction_result.code` and `transaction_result.message`. The documented acknowledgement is the same `130` response containing `reference_no`.

The PDFs do not define:

- Callback signing or authentication
- Shared secret/header
- IP allowlist
- Callback retry/replay behavior
- Success URL and Fail URL query parameters
- Exact browser return behavior after the hosted OTP flow
- Internal 3-D Secure protocol
- Payment Status API

## 5. Documented response codes

The supplied documents identify these principal codes:

- `100`: successful/processed
- `120`: initiated or redirect required
- `990`: in progress/pending
- `995`: failed
- `2000`: no active simulator for the supplied phone number
- `9902`: wrong API credentials or related configuration issue
- `9904`: duplicate reference detected
- `9915`: invalid transaction amount; amount must be greater than zero

Additional merchant/provider errors include inactive or missing merchant, IP not whitelisted, invalid credentials/setup, incomplete merchant/provider/commission setup, invalid sender, blacklisted number, insufficient balance, collection limits, invalid bank name, and undetermined status.

A `100` callback must not be treated as sufficient proof until the missing independent status-verification contract and callback-authentication requirements are confirmed.

## 6. Comparison with existing Faithful Hearts code

### Existing backend

`server/routers.ts` exposes:

- `payment.initiate`
- `payment.confirm`
- `payment.initiatePremium`
- `payment.confirmPremium`

The initiate procedures only create local pending rows. The confirm procedures generate local `CHAT-*` or `PREM-*` references and directly complete payments. No ZynlePay request, callback, status lookup, provider transaction ID, amount verification, currency verification, or merchant verification occurs.

`profile.upgradeToPremium` also directly grants Premium from a boolean confirmation input, and the admin manual-approval route can grant entitlements without provider verification.

### Existing frontend

`PaymentModal.tsx` performs:

1. Local `payment.initiate`
2. Fixed two-second delay
3. Local `payment.confirm`
4. Local success display

`PremiumCheckoutModal.tsx` performs the equivalent local flow. Its card UI collects card number, expiry, and CVC in browser state but does not use the documented ZynlePay hosted redirect. Its Mobile Money screen includes manual receiving numbers and local “activate” behavior rather than genuine provider communication.

### Existing database

Payments are stored in `chat_unlocks`, which contains only local status, amount, provider, reference, payer, target, and creation time. Premium uses `targetId = 0` as a sentinel. There is no provider transaction table or status/audit model.

Missing fields include product, plan, currency, unique internal reference, provider reference, transaction ID, operator reference, redirect URL, callback state, verification timestamp, fulfillment state, idempotency key, expected/verified amount, failure/cancellation/refund state, and redacted provider payload.

### Existing environment contract

`server/_core/env.ts` contains database, JWT, app URL, SMTP, and Turnstile variables. No ZynlePay sandbox/production variables exist. No provider credentials are configured in code.

### Existing HTTP routes

`server/_core/index.ts` has no ZynlePay callback routes. The future application routes may be:

- `POST /api/webhooks/zynlepay/mobile-money`
- `POST /api/webhooks/zynlepay/card`

These are proposed Faithful Hearts routes, not documented ZynlePay endpoints. Their public production URLs require the deployed backend HTTPS host.

## 7. Product integration design

### K35 individual chat unlock

The intended future flow is:

1. Authenticated user selects one target conversation.
2. Backend validates the target, product, fixed K35 amount, currency, payer, and provider eligibility.
3. Backend creates a unique pending internal payment record.
4. Backend sends the documented Mobile Money or Card initialization request using server-only credentials.
5. Mobile Money returns a pending/initiated state and provider references; Card returns a provider-hosted redirect URL when applicable.
6. Callback and independent Payment Status verification reconcile the transaction.
7. Only a verified successful transaction with matching reference, merchant, amount, and currency can atomically mark the payment fulfilled and permanently unlock that user-target conversation.
8. Duplicate callbacks or repeated browser returns must produce no second unlock.

### K99 Premium membership

The explicit current task requirement is K99 for 30 days. The existing code currently uses K75 for one month and K360 for three months, so the product is not aligned and is not ready.

The future verified fulfillment rules are:

- A successful K99 transaction starts Premium for 30 days.
- A verified renewal while Premium is active extends from the current expiry rather than shortening it.
- A verified payment after expiry starts from the verified successful payment time.
- No automatic recurring deduction should be introduced unless explicitly supported by ZynlePay and authorized by the customer.
- Initiated, pending, failed, cancelled, duplicate, mismatched, or unverifiable transactions must never grant Premium.

The supplied PDFs do not document recurring billing, so the product should remain one-time 30-day payments with explicit renewal.

## 8. Data preservation confirmation

This audit did not modify the production database or any records.

A future additive implementation can preserve:

- Existing user IDs and accounts
- Password hashes and login credentials
- JWT/session configuration
- Existing Premium flags and expiry data
- Existing conversations and messages
- Existing chat unlock/payment history
- Existing profiles, photos, and relationships

Future migrations must be additive and must not reset, recreate, delete, or overwrite existing users or payment history. Legacy `chat_unlocks` rows should be retained and treated as historical records while new verified transaction data is added separately or explicitly extended.

## 9. Readiness classification

### Ready for implementation

The following implementation design decisions are ready, subject to the missing provider contract:

- Preserve React/Express/tRPC/MySQL/TiDB/Drizzle architecture.
- Keep Card and Mobile Money in separate provider adapters.
- Keep credentials backend-only.
- Use provider-hosted Card checkout and never collect card credentials in Faithful Hearts.
- Add separate Card and Mobile Money webhook routes.
- Generate unique internal references before provider initialization.
- Validate K35 and K99 products server-side.
- Persist provider identifiers and status history.
- Use atomic, idempotent fulfillment for chat unlocks and Premium.
- Keep browser redirects and callbacks non-authoritative until independent verification succeeds.
- Preserve existing records through additive migrations.

### Awaiting ZynlePay confirmation

These are hard blockers:

1. Exact complete request URLs for `MomoDeposit` and `CardDeposit` in sandbox and production.
2. Payment Status API endpoint, HTTP method, headers, authentication, request body, lookup fields, response schema, and authoritative final-success code.
3. How amount, currency, merchant, and reference are represented in status responses.
4. Callback authentication: signature, HMAC, shared secret, IP allowlist, or another documented method.
5. Callback replay/retry behavior and idempotency expectations.
6. Card `method` type: integer versus `runTranAuthCapture` string.
7. Card `amount` type: integer versus quoted string.
8. Exact hosted-checkout browser return behavior and Success/Fail URL parameters.
9. Exact 3-D Secure/OTP completion and cancellation behavior.
10. Whether ZynlePay supports the required one-time Mobile Money and Card transaction flow for K35/K99.

### Awaiting merchant configuration

The merchant must confirm and configure:

- Sandbox Merchant Code
- Sandbox API ID
- Sandbox API Key
- Production credentials separately, only after approval
- Merchant account activation in sandbox
- Provider/simulator activation for Mobile Money test numbers
- MTN Mobile Money enablement
- Airtel Money enablement
- Zamtel Money enablement, if available
- Card channel enablement
- Visa enablement
- Mastercard enablement
- Supported currency/country configuration
- Amount and transaction limits
- Approved callback URLs
- Approved production Success URL and Fail URL
- IP allowlisting, if required
- Settlement and merchant balance configuration

The application must advertise only the methods confirmed as enabled by the merchant.

### Ready for sandbox testing

The application is not yet ready to run genuine sandbox transactions because no provider client, callback routes, status verifier, secrets, or exact endpoint contract has been implemented/configured.

Once the above provider details are supplied, sandbox testing can begin with:

- Successful Mobile Money payment
- Failed Mobile Money payment
- Pending Mobile Money payment
- Successful Card payment through hosted checkout
- Failed Card payment
- Cancelled Card payment
- Duplicate callback delivery
- Unknown/invalid reference
- Incorrect amount
- Incorrect currency
- K35 idempotent chat fulfillment
- K99 initial Premium activation
- Active Premium renewal extension
- Expired Premium renewal from verified payment time
- Persistence and restart behavior
- Existing login, users, conversations, and messages

Every result must be recorded as an actually executed provider test. No simulated response or fake transaction may be reported as successful.

## 10. Remaining blockers to genuine sandbox transactions

The blockers are:

1. Missing Payment Status API documentation for both channels.
2. Missing callback authentication/security contract.
3. Missing exact operation paths.
4. Unresolved Card field-type inconsistency.
5. No sandbox credentials configured in backend-only secrets.
6. No merchant/simulator/provider enablement confirmation.
7. No callback HTTPS URL configured for the deployed backend.
8. No provider adapters, callback routes, status verification, or idempotent fulfillment in the application.
9. Current local confirmation procedures and direct Premium bypass remain unsafe and must be isolated/replaced before enabling genuine payments.
10. Current Premium pricing/product behavior does not match the explicit K99/30-day requirement.

## Final status

| Payment method | Current status | Operational? |
|---|---|---|
| ZynlePay Mobile Money | Documentation partially sufficient for initialization shape, but no exact path, status API, callback security, provider client, credentials, or sandbox test | No |
| ZynlePay Card | Documentation partially sufficient for initialization and hosted redirect shape, but no exact path, status API, callback security, resolved field types, provider client, credentials, or sandbox test | No |

No payment method should be described to customers as live, verified, or production-ready until a genuine sandbox transaction has completed and been independently verified end to end.
