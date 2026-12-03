# Faithful Hearts — ZynlePay Integration Status Report

Date: 2026-12-03
Status: Documentation and implementation-readiness phase only

## Executive summary

Faithful Hearts does not yet have a working ZynlePay integration. The supplied documentation has been reviewed and the existing payment architecture has been audited, but no ZynlePay request has been sent, no sandbox transaction has been executed, and no payment method can be described as operational.

The current application contains local/manual payment procedures that are not provider-verified. They must not be used as evidence of a genuine payment integration and must be replaced or isolated before enabling real payments.

No live payments have been activated. No existing user records, login credentials, subscriptions, conversations, messages, profiles, or payment-history rows were modified.

## 1. Integration work completed so far

### Documentation review

The following supplied documents were reviewed:

- Mobile Money Deposit PDF: `/home/ubuntu/upload/zenleypay.pdf`
- Card Deposit API first PDF: `/home/ubuntu/upload/card1.pdf`
- Card Deposit API second PDF: `/home/ubuntu/upload/card2.pdf`

The documentation review extracted the available request envelopes, authentication fields, operation names, response structures, callback structures, acknowledgement response, transaction codes, redirect behavior, and provider error codes.

### Existing application audit

The Faithful Hearts application was inspected across:

- React/Vite frontend
- Express/tRPC backend
- Drizzle ORM schema and migrations
- MySQL/TiDB persistence layer
- Authentication and session boundaries
- Chat unlock flow
- Premium checkout flow
- Admin finance flow
- Premium expiry handling
- Backend environment configuration
- Express route registration
- Payment tests
- Existing payment-related documentation

The audit identified all current payment integration points and isolated the local confirmation stubs from the rest of the application.

### Reports created

- [ZynlePay initial audit](/home/ubuntu/christian-match-zambia/docs/zynlepay-audit.md)
- [ZynlePay Mobile Money contract review](/home/ubuntu/christian-match-zambia/docs/zynlepay-contract-review.md)
- [Combined Card and Mobile Money API report](/home/ubuntu/christian-match-zambia/docs/zynlepay-combined-api-report.md)
- [Card integration audit](/home/ubuntu/christian-match-zambia/docs/zynlepay-card-integration-audit.md)
- [Payment integration code audit](/home/ubuntu/christian-match-zambia/docs/payment-integration-code-audit.md)
- [Final implementation-readiness audit](/home/ubuntu/christian-match-zambia/docs/zynlepay-final-implementation-readiness.md)

### Validation completed

- Repository-wide search for ZynlePay clients, provider calls, callbacks, status APIs, and secrets completed.
- Payment router, database helpers, schema, migrations, checkout UI, admin finance UI, environment contract, server entrypoint, and tests inspected.
- `pnpm check` passed.
- No provider request was sent.
- No sandbox transaction was executed.
- No live payment was enabled.
- No production database or user records were changed.

## 2. Exact documented API operations and endpoints

### Confirmed base URLs

The supplied documentation identifies these environment base URLs:

- Sandbox: `https://sandbox.zynlepay.com/zynlepay/jsonapi/`
- Production: `https://payments.zynlepay.com/zynlepay/jsonapi/`

These URLs are documented as environment bases. They are not, by themselves, confirmation of the final HTTP request URL for a particular operation.

### Confirmed operation names

The supplied documents identify:

- Mobile Money: `POST MomoDeposit`
- Card: `POST CardDeposit`

The documents do not unambiguously expose the complete path suffix to use after the base URL. Therefore, the exact fully qualified request URLs are **not confirmed**. The application must not guess a path such as `/MomoDeposit` or `/CardDeposit` without ZynlePay confirmation.

### Confirmed headers

The documented JSON headers are:

```http
Content-Type: application/json
Accept: */*
```

### Mobile Money authentication and request

The Mobile Money request example uses this envelope:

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

Documented Mobile Money fields:

- `merchant_id`
- `api_id`
- `api_key`
- `channel`
- `method`
- `sender_id`
- `reference_no`
- `amount`

The document shows `channel: "momo"` and `method: "runBillPayment"`.

### Mobile Money initial response

The documented initial response includes:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `sender_id`
- `operator`
- `transaction_date`

No Mobile Money redirect URL is documented in the supplied PDF.

### Card authentication and request

The Card request example uses this structure:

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

Documented Card fields:

- Authentication: `merchant_id`, `api_id`, `api_key`, `channel`
- Transaction: `method`, `reference_no`, `amount`, `description`
- Customer/address: `first_name`, `last_name`, `address`, `email`, `phone`, `city`, `state`, `currency`, `zip_code`, `country`

The documentation contains an unresolved type conflict:

- The table labels `method` as an integer, while the example uses the string `runTranAuthCapture`.
- The table labels `amount` as an integer, while the example shows a quoted value.

### Card initial response and hosted checkout

The documented Card initial response includes:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `redirect_url`
- `amount`
- `transaction_date`

The example uses code `120` and description `Redirect`. The returned `redirect_url` points to a provider-hosted OTP/card-verification flow. Faithful Hearts must not build its own OTP form or store card number, CVV, or OTP.

The localhost-style redirect shown in the documentation is an example and cannot be used as a production callback or checkout configuration.

### Callback contract shown in the documentation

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

The documented acknowledgement response is:

```json
{
  "response_code": "130",
  "reference_no": "..."
}
```

The PDFs do not document callback signatures, HMAC/shared secrets, IP allowlisting, canonical signing, replay protection, or retry behavior.

### Documented response codes

The primary codes identified are:

- `100`: successful
- `120`: initiated or redirect required
- `990`: in progress/pending
- `995`: failed
- `2000`: no active simulator
- `9902`: wrong API credentials or related configuration issue
- `9904`: duplicate reference
- `9915`: invalid amount; amount must be greater than zero

Additional provider and merchant configuration errors are documented, including inactive merchant, missing merchant, non-whitelisted device IP, incomplete account/provider/commission setup, invalid sender, blacklisted number, insufficient balance, collection limits, invalid bank details, and undetermined status.

## 3. Comparison with the existing Faithful Hearts codebase

### Current backend payment procedures

The existing router exposes:

- `payment.initiate`
- `payment.confirm`
- `payment.initiatePremium`
- `payment.confirmPremium`

The initiate procedures create local pending rows. The confirmation procedures generate local `CHAT-*` or `PREM-*` references and directly grant access. They do not call ZynlePay, receive callbacks, query Payment Status, verify amounts, verify currency, verify merchant identity, or verify provider transaction IDs.

The application also contains:

- A direct `profile.upgradeToPremium` entitlement path.
- An admin manual-approval path that can complete a payment and grant Premium.

These paths are not provider-verified and must not be treated as genuine ZynlePay fulfillment.

### Current frontend payment flows

`PaymentModal.tsx` performs a local initiation, waits two seconds, calls local confirmation, and displays success.

`PremiumCheckoutModal.tsx` performs the equivalent local flow. Its Card form collects card fields in browser state but does not use ZynlePay-hosted checkout. Its Mobile Money screen includes manual receiving details and a local activation action.

There is no browser status polling, provider redirect handling, callback-driven state, or verified-payment success state.

### Current data model

Payments are stored in `chat_unlocks` with:

- payer
- target
- local status
- amount
- provider enum
- local reference
- creation time

Premium payments reuse this table with `targetId = 0`.

The schema has no provider transaction ID, operator reference, currency, callback state, verification timestamp, fulfillment state, refund/cancellation state, idempotency key, or unique provider reference constraint.

### Current provider configuration

`server/_core/env.ts` has no ZynlePay variables. There are no sandbox or production Merchant Code, API ID, API Key, base URL, callback, or provider enablement settings in the backend environment contract.

### Current routes

No ZynlePay webhook routes exist. The future application route design may use:

- `POST /api/webhooks/zynlepay/mobile-money`
- `POST /api/webhooks/zynlepay/card`

These are proposed Faithful Hearts routes, not provider-documented ZynlePay endpoints.

## 4. Sandbox readiness by payment method

| Payment method | Documentation readiness | Code readiness | Credentials/configuration | Sandbox-ready? | Operational? |
|---|---|---|---|---|---|
| Mobile Money | Initialization shape and callback fields partially documented | No provider client, callback route, status verifier, or fulfillment | Sandbox credentials and simulator/merchant enablement absent | No | No |
| Card | Initialization and hosted redirect shape partially documented | No provider client, hosted redirect handling, callback route, status verifier, or fulfillment | Card channel/brand enablement and sandbox credentials absent | No | No |

Neither payment method is ready for a genuine sandbox transaction until the missing provider contract and merchant configuration are supplied and implemented.

## 5. Backend, database, authentication, and deployment dependencies

### Backend dependencies

Required before implementation:

- Exact provider request URLs.
- Provider adapter for Mobile Money.
- Provider adapter for Card.
- Backend-only credential loading.
- Server-side product and amount validation.
- Callback routes separated by channel.
- Callback authentication and replay protection.
- Payment Status verification.
- Redacted provider request/response logging.
- Atomic idempotent entitlement fulfillment.
- Pending, successful, failed, cancelled, and refunded state handling.

### Database dependencies

An additive migration is required for provider transaction data. Existing records must remain intact. The future model should explicitly store product, currency, internal reference, provider references, status code, callback state, verification state, fulfillment state, timestamps, and idempotency data.

The existing `chat_unlocks` history must not be deleted or reset. It should remain available as historical data while new verified payment records are added or extended safely.

### Authentication dependencies

No authentication replacement is required for the payment integration. Existing authenticated users should initiate payments through protected procedures. Callback routes must not rely on browser authentication; they must authenticate the provider callback using the provider-documented mechanism and reconcile only known internal references.

Existing password hashes, JWT/session secrets, user IDs, accounts, and sessions must remain unchanged.

### Deployment dependencies

Before sandbox callbacks can be tested:

- A reachable HTTPS backend URL is required.
- Sandbox callback URLs must be registered exactly in the ZynlePay dashboard.
- Production callback URLs must never use localhost.
- Sandbox and production base URLs and credentials must remain separate.
- Railway or another deployment host must expose the backend callback routes if testing outside the local environment.
- CORS, reverse proxy routing, request body handling, health checks, and timeout behavior must support provider callbacks.

## 6. Data and account preservation status

Existing data remains intact. This audit made no database changes.

The following remain preserved:

- Existing registered user accounts.
- Password hashes and login credentials.
- JWT/session configuration.
- User IDs and relationships.
- Existing Premium flags and expiry fields.
- Conversations and chat history.
- Messages and profiles.
- Existing payment and chat-unlock history.

Any future implementation must use additive migrations and must not reset, recreate, delete, or overwrite these records.

## 7. Exact information to request from ZynlePay support

Request the following in writing or as official documentation/export:

### API paths and transport

1. The exact complete sandbox URL for `MomoDeposit`.
2. The exact complete production URL for `MomoDeposit`.
3. The exact complete sandbox URL for `CardDeposit`.
4. The exact complete production URL for `CardDeposit`.
5. Required HTTP method, headers, timeout, content encoding, and TLS requirements for each operation.

### Payment Status API

6. Exact Payment Status endpoint for Mobile Money.
7. Exact Payment Status endpoint for Card.
8. HTTP method and required headers.
9. Authentication envelope and required credentials.
10. Lookup fields: merchant reference, provider reference, transaction ID, or other identifier.
11. Complete request and response examples.
12. Authoritative final-success response code/status.
13. Pending, failed, cancelled, refunded, reversed, ambiguous, and unknown statuses.
14. Amount, currency, merchant, customer, and reference fields returned for independent validation.
15. Whether status requests are rate-limited or require a polling interval.

### Callback security

16. Callback signature or HMAC specification.
17. Shared secret or callback credential configuration.
18. Required signature headers and canonical payload format.
19. IP allowlist or source-verification requirements.
20. Callback retry behavior and duplicate delivery rules.
21. Required acknowledgement status/body and acknowledgement timeout.
22. Whether callback payloads can be replayed and how to detect replay.

### Card flow

23. Correct data types for `method` and `amount`.
24. Whether `runTranAuthCapture` is the required method value.
25. Exact hosted-checkout redirect and return behavior.
26. Success URL and Fail URL query parameters.
27. 3-D Secure/OTP cancellation, timeout, and completion behavior.
28. Whether card data ever reaches the merchant backend; Faithful Hearts requires that raw card data not reach or be stored by the application.
29. Supported card brands and the merchant-specific enablement status of Visa and Mastercard.
30. Supported currencies, countries, minimum/maximum amounts, and transaction limits.

### Mobile Money flow

31. Supported operators and merchant enablement for MTN, Airtel, and Zamtel.
32. Required sender ID format and phone-number normalization rules.
33. Sandbox simulator numbers or test profiles for success, failure, pending, duplicate, and timeout scenarios.
34. Whether Mobile Money callbacks are sent for every final status.
35. Whether a status query is mandatory after callback receipt.

### Merchant configuration

36. Sandbox Merchant Code.
37. Sandbox API ID.
38. Sandbox API Key delivery process through a secure channel.
39. Sandbox account activation status.
40. Device/server IP allowlisting requirements.
41. Approved sandbox callback URL registration process.
42. Production approval, settlement, balance, and transaction-limit requirements.

Credentials must not be pasted into this conversation. They should be entered into backend-only project secrets through the approved secret-management mechanism.

## 8. Blockers

The remaining blockers are:

1. No exact full operation paths.
2. No Payment Status API contract.
3. No documented callback authentication.
4. No callback replay/retry contract.
5. Unresolved Card `method` and `amount` types.
6. No confirmed Card hosted-checkout return behavior.
7. No confirmed Visa/Mastercard merchant enablement.
8. No confirmed MTN/Airtel/Zamtel sandbox enablement or simulator setup.
9. No backend sandbox credentials configured.
10. No provider adapters or callback routes in the application.
11. No verified-payment database model or idempotent fulfillment transaction.
12. Existing local confirmation and direct Premium bypass paths remain unsafe.
13. Current Premium pricing code does not match the explicit K99/30-day product requirement.
14. No genuine sandbox transaction has been executed or independently verified.

## 9. Next actions

1. Request the complete missing contract from ZynlePay using the support checklist above.
2. Confirm merchant-enabled channels and card brands.
3. Obtain sandbox credentials securely; do not put them in chat or frontend variables.
4. Confirm the deployed HTTPS backend callback host.
5. Implement separate, documented provider adapters only after the exact contracts are confirmed.
6. Add additive payment persistence and idempotent verified fulfillment while preserving all legacy records.
7. Replace local confirmation and Card field collection with provider-hosted/pending/verified states.
8. Execute genuine sandbox scenarios and record actual responses.
9. Validate K35 chat unlock and K99 30-day Premium renewal/expiry behavior.
10. Review all results before any production credential or live-payment activation.

## Final conclusion

Faithful Hearts is currently in the integration-readiness and provider-clarification phase. The supplied PDFs confirm the existence and general shape of `POST MomoDeposit` and `POST CardDeposit`, but they do not confirm complete callable URLs or the independent verification/security contract required for production-grade payments.

Neither Mobile Money nor Card Payments is operational. No mock success, fabricated response, or simulated transaction has been used as evidence. Existing accounts and payment-related data remain intact, and no live payment has been activated.
