# ZynlePay integration audit

Date: 2026-12-02
Application: Faithful Hearts (`christian-match-zambia`)

## Official sources inspected

- [ZynlePay Sandbox](https://sandbox.zynlepay.com/)
- [ZynlePay Sandbox registration](https://sandbox.zynlepay.com/register)
- [ZynlePay official website](https://www.zynlepay.com/)
- [ZynlePay API Integration page](https://www.zynlepay.com/cms/content/api)
- [ZynlePay Developers page](https://www.zynlepay.com/cms/content/developers)
- [ZynlePay Payment Gateway page](https://www.zynlepay.com/cms/content/paymentgateway)

## Confirmed provider facts

The public sandbox portal describes itself as the place to learn authentication, consume API endpoints, and integrate applications. It exposes links for account creation and sign-in, and says developers should sign up, test APIs, and obtain production access after complying with API requirements.

The public portal advertises documentation categories named API reference docs, code snippets, API fundamentals, and a simulator sandbox. In the public HTML, those documentation cards are `javascript:void(0)` and do not expose a public API URL or contract. The public pages therefore do not establish any usable endpoint, authentication header, request schema, response schema, callback signature, signature-verification method, merchant-method discovery operation, refund operation, or sandbox test credentials.

The public commercial site says ZynlePay supports card payments and mobile-money payments at a high level, and its API Integration page says the API can integrate online payments. These pages do not prove that any particular payment method is enabled for the Faithful Hearts merchant account.

The sandbox registration page requires an account type, name, email, password, industry, phone, NRC, and address. No merchant account is available in this project, and no credentials or account configuration were provided.

## Existing application audit

- Frontend: React 19, Vite, TypeScript, Tailwind.
- Backend: Node.js, Express, tRPC 11.
- Database: MySQL/TiDB through Drizzle ORM.
- Authentication: local email/password with bcrypt and JWT, plus existing social-auth infrastructure.
- Payment tables: the existing `chat_unlocks` table is currently also used for premium payment records.
- Existing provider enum: `mtn`, `airtel`, `zamtel`, `visa`, and legacy `mock`.
- Existing payment procedures: `payment.initiate`, `payment.confirm`, `payment.initiatePremium`, and `payment.confirmPremium`.
- Existing premium fields: `users.isPremium`, `premiumSince`, and `premiumExpiresAt`.
- Existing server entrypoint: `server/_core/index.ts`.
- No ZynlePay environment variables or provider client exist.

## Critical pre-existing payment issue

The current `payment.confirm` and `payment.confirmPremium` procedures are not provider verification. They accept an internal payment ID, generate a local `CHAT-*` or `PREM-*` reference when one is not supplied, mark the local record complete, and activate the entitlement. The current UI also waits briefly and then calls these procedures. This is not a genuine ZynlePay integration and must not be represented as one.

The current card forms are also only local fields. They are not connected to a documented PCI-compliant ZynlePay card flow. Raw card fields must not be sent to Faithful Hearts or logged, and no live card charging can be enabled until ZynlePay documents the hosted/tokenized flow.

## Implementation blocker

A genuine integration cannot be implemented safely from the public pages alone. Adding guessed ZynlePay endpoints, headers, fields, callbacks, or status values would violate the project requirements and could create false payment records or unauthorized entitlements.

Before implementation, the provider must supply or expose through the authenticated sandbox account:

1. Sandbox base URL and production base URL.
2. Authentication method and exact credential names.
3. Payment initialization endpoint and complete request/response schema.
4. Supported payment-method discovery or merchant configuration details.
5. Mobile-money prompt flow, including required phone format and provider identifiers.
6. Card flow, preferably hosted checkout or tokenization; Faithful Hearts must never handle raw card credentials unless the provider's PCI-compliant contract explicitly requires a secure tokenization mechanism.
7. Status/verification endpoint and authoritative success, pending, failed, cancelled, and refunded states.
8. Callback/notification URL contract, authentication/signature verification, replay protection, and retry behavior.
9. Idempotency/reference requirements.
10. Refund and reconciliation behavior, if supported.
11. Sandbox test credentials and documented test scenarios.
12. Production approval, enabled payment methods, settlement configuration, and callback approval requirements.

No source-code or database migration has been made for ZynlePay at this audit stage. No sandbox transaction was executed, and no live payment was enabled or published.

## Intended product values after provider contract confirmation

- Chat unlock: K35 ZMW, one-time, permanently tied to the authenticated payer and intended target conversation.
- Premium: K99 ZMW for 30 days.
- Renewal during an active period extends from the existing expiry; renewal after expiry starts at the verified successful payment time.
- Fulfillment must occur only after server-side provider verification and must be idempotent inside a database transaction.

## Next safe step

Create or access the Faithful Hearts merchant sandbox account at [sandbox.zynlepay.com](https://sandbox.zynlepay.com/), enable only the payment methods approved for that account, and make the authenticated API reference/credentials available through the project's secure secrets/configuration mechanism. Do not paste secrets into chat. Once the contract is available, the existing payment flow can be replaced additively without replacing the database or application architecture.
