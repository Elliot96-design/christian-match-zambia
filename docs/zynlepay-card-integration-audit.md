# ZynlePay Card integration audit — Faithful Hearts

Date: 2026-12-02
Scope: Audit only. No application code, schema, secrets, routes, or deployment configuration changed.

## Existing Mobile Money/payment architecture

The current Faithful Hearts application does not contain a ZynlePay Mobile Money integration. A repository search found no ZynlePay client, no `MomoDeposit` call, no provider-status request, and no webhook route.

The current payment procedures are `payment.initiate`, `payment.confirm`, `payment.initiatePremium`, and `payment.confirmPremium`. They write local rows to `chat_unlocks`. The confirmation procedures currently mark rows complete and activate access using locally generated `CHAT-*` or `PREM-*` references. They do not contact ZynlePay or independently verify a provider transaction. This existing flow must not be presented as a genuine Mobile Money or Card integration.

The current schema stores only a local payment status, amount, provider enum, local reference, and timestamp. It does not yet store provider transaction IDs, operator references, callback timestamps, verification timestamps, redirect URLs, callback replay keys, or a complete payment product/currency/fulfillment state.

The current card UI collects card number, expiry, and CVC in Faithful Hearts. Those fields are not sent to a provider, and the current flow calls the local confirmation procedure after a short delay. This must be replaced with a provider-hosted redirect flow. Faithful Hearts must not store or submit raw card credentials to its own backend.

## Card API facts documented in the supplied PDFs

The supplied Card Deposit PDFs identify these base URLs:

- Sandbox: `https://sandbox.zynlepay.com/zynlepay/jsonapi/`
- Production: `https://payments.zynlepay.com/zynlepay/jsonapi/`

The documented operation is `POST CardDeposit`. The PDFs require JSON request headers `Content-Type: application/json` and `Accept: */*`.

The request envelope has an `auth` object and a `data` object. The authentication fields are `merchant_id`, `api_id`, `api_key`, and `channel`, with the Card example using `channel: "card"`. The Card example's method is `runTranAuthCapture`.

The documented Card data fields are `method`, `reference_no`, `amount`, `description`, `first_name`, `last_name`, `address`, `email`, `phone`, `city`, `state`, `currency`, `zip_code`, and `country`. The table labels `method` as an integer, but the code example uses the string `runTranAuthCapture`; the table labels `amount` as an integer, while the example displays a quoted value. This inconsistency requires provider clarification or a genuine sandbox contract test before coding the request serializer.

The initial response contains `response_code`, `response_description`, `reference_no`, `transaction_id`, `operator_reference`, `redirect_url`, `amount`, and `transaction_date`. The example uses code `120`, description `Redirect`, and a provider-hosted `/hosted/otp/payId=...` redirect URL.

The callback example contains `isAcknowledged`, `amount`, `phone`, `operator`, `response_code`, `response_description`, `operator_reference`, `reference_no`, `transaction_date`, `transaction_status`, `merchant_callback_url`, and `transaction_result` with `code` and `message`.

The documented callback acknowledgement is:

```json
{
  "response_code": "130",
  "reference_no": "..."
}
```

The Card PDFs list the main response codes `100` successful, `120` initiated/redirect, `990` pending/in progress, and `995` failed, plus merchant, credential, duplicate-reference, provider, amount, and setup errors. Card page 2 also shows `9915` for an invalid transaction amount.

## Planned Faithful Hearts routes

The application can use separate backend webhook routes so Card and Mobile Money payloads cannot be mixed:

- `POST /api/webhooks/zynlepay/card`
- `POST /api/webhooks/zynlepay/mobile-money`

The public production URL must be the actual HTTPS backend host plus the route. A localhost URL must not be registered in the production ZynlePay dashboard. The provider-specific dashboard Success URL and Fail URL still require confirmation because the supplied Card PDFs do not define their exact redirect query parameters or return behavior.

## Missing provider contract that blocks safe implementation

The supplied documents do not provide a Payment Status API endpoint, request envelope, lookup fields, response structure, or authoritative final-success rule. They also do not document callback signatures, webhook authentication, IP allowlisting, or a shared secret for callback validation.

Without those details, the backend cannot satisfy the requirement to independently verify every transaction before granting K35 chat access or K99 Premium access. A Card redirect, callback code `100`, or locally generated reference cannot safely activate an entitlement without a documented status lookup and verified amount, currency, merchant, and reference.

The PDFs also do not establish the exact path suffix for the `CardDeposit` operation beyond the operation name and base URL, so the implementation must not guess whether the request path is the bare base URL, `/CardDeposit`, or another provider-specific path.

## Required backend-only configuration after the contract is complete

The eventual implementation will need separate sandbox and production configuration containing the provider-approved base URL, Merchant Code, API ID, API Key, and HTTPS callback configuration. The exact environment-variable names can be chosen internally, but the values must be stored only in backend Project Secrets. No `VITE_` or browser-exposed variable may contain an API key or Merchant Code.

## Decision

No Card integration was implemented in this audit. No ZynlePay credentials were requested or stored. No provider request was sent. No sandbox transaction was executed. No live payment was enabled or published.

Implementation can begin only after the Payment Status API documentation, exact operation paths, callback authentication requirements, and merchant-enabled card brands are confirmed. At that point the Card adapter can be added alongside the Mobile Money adapter without replacing the existing database or application architecture, and entitlement fulfillment can be made idempotent inside a database transaction.
