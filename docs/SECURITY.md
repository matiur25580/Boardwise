# Security notes

- Never commit secrets. Use environment variables and start from .env.example.
- Logs redact authorization, cookies, password, token, secret and email fields.
- JSON request bodies are limited to 32 KiB.
- CORS is restricted to the configured origin; credentials are enabled for a future cookie session design.
- Helmet headers are enabled and the Express identification header is disabled.
- This foundation does not claim authentication, tenant isolation, role enforcement, secure file storage, rate limiting, MFA, SSO or immutable audit history.
- Do not use real board packs, director personal information, legal advice, market-sensitive or privileged material in this preview.
- Production requires threat modelling, secrets management, scanning, backup/restore testing, access-control testing and independent security review.
