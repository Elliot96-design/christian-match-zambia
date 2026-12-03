# Faithful Hearts — ZynlePay Card and Mobile Money API analysis

Date: 2026-12-02
Scope: Documentation analysis only. No application code, database schema, secrets, routes, or deployment configuration were changed.

## 1. Official base URLs and operations

Both supplied Card Deposit PDFs identify these base URLs:

- Sandbox: `https://sandbox.zynlepay.com/zynlepay/jsonapi/`
- Production: `https://payments.zynlepay.com/zynlepay/jsonapi/`

The documented Card Deposit operation is `POST CardDeposit`.

The earlier Mobile Money PDF documents `POST MomoDeposit` against the same base-URL pattern.

The PDFs show the operation name and base URL, but they do not display a more specific path suffix beyond the documented operation name. The implementation must use the exact route exposed by the authenticated ZynlePay documentation/client, rather than inventing a path by concatenating or changing capitalization.

## 2. HTTP headers and authentication

The Card Deposit documentation requires these headers:

```http
Content-Type: application/json
Accept: */*
```

The request body contains an `auth` object with these required fields:

```json
{
  "merchant_id": "...",
  "api_id": "...",
  "api_key": "...",
  "channel": "card"
}
```

The Mobile Money example uses the same authentication fields and uses `channel: "momo"`.

The API key is a backend secret. It must remain in backend-only Manus Project Secrets and must never be included in browser JavaScript, public Vite variables, logs, payment history, or callback responses.

## 3. Card Deposit request body

The Card Deposit request has an `auth` object and a `data` object. The documented example is structurally:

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

The parameter table marks these fields as required:

- Authentication: `api_key` string, `api_id` string, `merchant_id` string, `channel` string.
- Transaction: `description` string, `reference_no` string, `amount` integer, `method` integer according to the table.
- Customer/address: `first_name` string, `last_name` string, `address` string, `email` string, `phone` string, `city` string, `state` string, `currency` string, `zip_code` string, and `country` string.

There is a documented inconsistency that must be clarified before implementation: the Card Deposit parameter table labels `method` as an integer, while the code sample uses the string `runTranAuthCapture`. The sample also represents `amount` as a quoted value even though the table describes it as an integer. Faithful Hearts must not silently choose one interpretation without provider confirmation or a verified sandbox request that establishes the accepted type.

The Card example indicates `currency` is a currency code and `country` is a country code. The table examples visible in the supplied PDF identify ZMW as the currency example for Zambian Kwacha and ZMB as the country example for Zambia. Faithful Hearts should send the provider-approved values for the actual transaction rather than relying on client-supplied currency/country values.

## 4. Card initialization and redirect flow

The documented initial Card Deposit response contains:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `redirect_url`
- `amount`
- `transaction_date`

The example returns `response_code: "120"` with `response_description: "Redirect"`. The `redirect_url` example points to a hosted OTP page with a payment identifier, similar to:

```text
http://localhost:3000/hosted/otp/payId=XXXXXXXXXX
```

The localhost value is an example in the provider documentation, not a production configuration. In Faithful Hearts, the backend must return the provider-issued redirect URL to the authenticated browser only after recording a pending internal transaction. The browser may navigate to that provider URL, but a browser return or success page is not proof of payment.

The Card Deposit PDF does not specify a separate Faithful Hearts success/fail route contract, query parameters, or whether the provider redirects to the merchant Success URL or Fail URL configured in the dashboard. Those settings must be mapped only after the provider's callback/redirect documentation confirms the exact behavior.

## 5. 3D Secure, OTP, and bank verification

The provider's Card Deposit response identifies a hosted redirect URL whose example path contains `/hosted/otp/` and a payment identifier. This establishes that the customer is redirected to a ZynlePay-hosted OTP/card-verification page after initialization.

The supplied PDF does not document the internal 3D Secure challenge protocol, issuer-bank verification messages, OTP submission fields, callback query parameters, or the exact browser-return behavior. Faithful Hearts must therefore not build its own OTP form, collect OTP values, collect CVV, or claim completion from the redirect. The customer should remain on the provider-hosted page, and the server should rely on the provider callback plus independent status verification.

## 6. Card callback payload and acknowledgement

The Card callback example contains these fields:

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

The callback response shown is:

```json
{
  "response_code": "130",
  "reference_no": "..."
}
```

The Card Deposit PDF identifies a dashboard-configured callback URL but does not state a callback signature, shared-secret header, IP allowlist, or canonical signing algorithm. That is a security gap that must be clarified with ZynlePay before treating callbacks as trusted notifications.

For the existing application, the planned internal route separation remains:

- Mobile Money: `POST /api/webhooks/zynlepay/mobile-money`
- Card: `POST /api/webhooks/zynlepay/card`

These are Faithful Hearts application routes, not claimed ZynlePay routes. The final public HTTPS host must be selected from the deployed backend. Localhost must not be entered in a production ZynlePay dashboard.

## 7. Documented Card response codes

The Card Deposit documents the following main transaction codes:

- `100`: Transaction successful.
- `120`: Transaction initiated.
- `990`: Transaction in progress/pending.
- `995`: Payment failed.
- `2000`: No active simulator for the phone number provided.
- `9902`: Wrong API credentials.
- `9904`: Duplicate reference number detected.

The broader transaction table additionally lists merchant/configuration and provider errors including merchant inactive/not found, device IP not whitelisted, invalid credentials/setup, incomplete merchant account, invalid sender/receiver ID, duplicate reference, blacklisted number, incomplete commission/provider setup, insufficient merchant balance, collection-limit exceeded, invalid bank name, and inability to determine transaction status. Card PDF page 2 adds `9915`, described as an invalid transaction amount where the amount should be greater than zero.

The provider transaction-response table includes customer and provider outcomes such as PIN not provided, transaction not found, customer barred/unregistered, unable to complete, invalid amount, wrong PIN, insufficient funds, transaction limit exceeded, invalid mobile number, timeout, ambiguous provider response, unknown provider response, and successful processing.

## 8. Mobile Money comparison

The earlier Mobile Money Deposit contract uses the same `auth`/`data` envelope and the same required authentication fields, but it uses `channel: "momo"` and the documented example uses `method: "runBillPayment"`. Its required transaction fields are `sender_id`, `amount`, and `reference_no`.

Mobile Money's initial response does not show `redirect_url`; it shows `response_code`, `response_description`, `reference_no`, `transaction_id`, `operator_reference`, `sender_id`, `operator`, and `transaction_date`.

Mobile Money and Card must therefore remain separate provider adapters. Their method values, customer fields, initial responses, and likely completion behavior must not be treated as interchangeable.

## 9. Final-status verification gap

Neither supplied Card PDF page documents the Payment Status API endpoint, request envelope, status lookup fields, response fields, or authentication behavior. The Mobile Money PDF also does not provide that contract.

This means the complete requirement to independently verify a transaction before entitlement fulfillment is not yet implementable from the supplied documents. A callback with code `100` or a Card `redirect_url` return must remain pending until the Payment Status API contract is provided and a genuine sandbox status lookup confirms the transaction amount, currency, merchant, reference, and final successful status.

## 10. Faithful Hearts implementation plan after authorization and missing documentation

The existing architecture can support the integration additively. The backend would create a pending internal payment record before calling ZynlePay, generate a unique reference, validate the fixed product amount server-side, call the correct provider adapter, persist the provider identifiers and redirect URL, and expose only the pending/redirect state to the authenticated user.

The Mobile Money callback and Card callback would validate the received reference and transaction ownership, record the raw provider status fields without secrets, return the documented `130` acknowledgement, and trigger a server-side status lookup. Only a verified final success with the expected product amount, currency, merchant, and reference would enter a database transaction that fulfills the chat unlock or Premium period idempotently.

No Premium renewal or chat unlock should occur for `120`, `990`, `995`, malformed callbacks, duplicate references, mismatched amounts, mismatched currency, unknown references, or unverifiable statuses.

## 11. Outstanding requirements before implementation

The second documentation set still needs to provide the Payment Status API contract. ZynlePay should also clarify the `method` and `amount` type inconsistency in Card Deposit, the exact operation path behind `CardDeposit` and `MomoDeposit`, callback authentication, the production Success URL/Fail URL behavior, whether callbacks are retried, and the merchant-specific enablement of Card, Visa, Mastercard, MTN, Airtel, and Zamtel methods.

No application code has been modified from this analysis. No credentials were requested or stored in chat. No sandbox transaction was executed, and no live payment was enabled or published.
