# ZynlePay contract review

Date: 2026-12-02
Source: user-supplied `zenleypay.pdf`

## Mobile Money Deposit contract found in the PDF

The PDF documents these base URLs:

- Sandbox: `https://sandbox.zynlepay.com/zynlepay/jsonapi/`
- Production: `https://payments.zynlepay.com/zynlepay/jsonapi/`

The documented operation is `POST MomoDeposit`. The screenshot's code sample shows JSON headers:

- `Content-Type: application/json`
- `Accept: */*`

The request body is an object containing an `auth` object and a `data` object:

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

The PDF's parameter table describes these required fields:

- `api_key`: API key.
- `api_id`: API ID.
- `sender_id`: sender of the message/payment.
- `merchant_id`: unique merchant identifier.
- `channel`: medium or method used to access the service.
- `method`: specific API method being called.
- `amount`: amount of money to transfer, documented as an integer.
- `reference_no`: unique transaction reference number.

The screenshot example uses `channel: "momo"` and `method: "runBillPayment"`. These values are taken from the supplied documentation and are not inferred from another API.

The initial response fields shown are:

- `response_code`
- `response_description`
- `reference_no`
- `transaction_id`
- `operator_reference`
- `sender_id`
- `operator`
- `transaction_date`

The documented initial example returns response code `120` and description `Transaction is initiated`.

## Callback contract found in the PDF

The callback example contains:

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

The callback acknowledgement shown in the PDF is:

```json
{
  "response_code": "130",
  "reference_no": "..."
}
```

The callback response table documents:

- `100`: Successful Transaction.
- `990`: Pending Transaction.
- `995`: Failed Transaction.
- `2000`: No active simulator for the phone number provided.
- `9902`: Wrong API credentials.
- `9904`: Duplicate reference number detected.

The transaction response-code table additionally shows:

- `100`: Transaction successful.
- `120`: Transaction initiated.
- `990`: Transaction in progress.
- `995`: Payment failed.
- `9900`: Merchant not active.
- `9901`: Merchant not found.
- `9902`: Requesting device IP is not whitelisted.
- `9903`: Invalid Merchant API Credentials or Setup Not Complete.
- `9904`: Merchant Account Setup Not Complete.
- `9905`: Invalid Sender/Receiver ID.
- `9906`: Duplicate reference number detected.
- `9907`: Number is blacklisted.
- `9908`: Merchant Commission Setup Not Complete.
- `9909`: Merchant Payment Provider Setup Not Complete.
- `9910`: Merchant setup not complete.
- `9911`: Merchant insufficient balance: ZMW.
- `9912`: Request amount exceeds Collection limit.
- `9913`: Invalid or wrong bank name provided.
- `9914`: Cannot determine transaction status now.

Provider transaction responses shown include `889` through `899`, `999`, and `100`, including PIN, customer, mobile-number, timeout, ambiguous-response, unknown-provider, and successful outcomes.

## Application callback route design

The provider dashboard has separate Mobile Money and Card callback settings. For Faithful Hearts, the backend should use separate HTTPS webhook routes so the payload contracts cannot be confused:

- Mobile Money callback: `POST /api/webhooks/zynlepay/mobile-money`
- Card callback: `POST /api/webhooks/zynlepay/card`

The production callback URL must be the deployed HTTPS application URL plus the route, for example:

`https://<approved-faithful-hearts-backend-host>/api/webhooks/zynlepay/mobile-money`

The exact host is not being hardcoded because the deployment host and public backend routing have not been confirmed. Localhost must not be used for production configuration.

The callback handler must return the documented `130` acknowledgement with the original `reference_no`, but it must not grant an entitlement solely because a callback says `100`. The application must independently verify the transaction through the documented Payment Status API before fulfillment.

## Missing documentation that blocks implementation

The supplied PDF is a Mobile Money Deposit reference only. It does not provide the exact:

1. Card API endpoint, request envelope, fields, card-hosting/tokenization flow, or response contract.
2. Payment Status API endpoint, request envelope, fields, authentication, response contract, and authoritative success criteria.
3. Callback authentication/signature or source-verification requirements.
4. Whether the Mobile Money callback's `response_code` must be treated as a status lookup input or whether a separate status request is mandatory for all states.
5. Exact production callback host/routing requirements for the existing Faithful Hearts deployment.

No ZynlePay code or migration was added from this PDF alone. The current local confirmation procedures remain unsafe and must be replaced before payments are presented as genuine. Card and Payment Status documentation are required before implementing the complete payment flow and entitlement fulfillment.
