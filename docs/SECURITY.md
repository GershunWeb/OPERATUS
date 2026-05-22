# Security Checklist

- Replace `.env.example` secrets before any shared environment.
- Enable provider signature verification for Stripe, WhatsApp and Telegram webhooks.
- Encrypt integration credentials with cloud KMS; never store raw OAuth tokens.
- Rotate refresh tokens on every refresh in a hardened release.
- Add device/session management UI for owners.
- Add per-role endpoint tests for all mutating routes.
- Enable CSP headers once external asset domains are finalized.
- Run dependency scanning in CI and block critical vulnerabilities.
- Add audit log export with immutable retention for regulated customers.
- Add DPA, privacy policy, subprocessor list and data deletion workflow before commercial launch.
