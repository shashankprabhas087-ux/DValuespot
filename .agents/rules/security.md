---
trigger: model_decision
description: Apply when implementing authentication, account data, storage, forms, user data, or external services.
---

# Security Rule

- Treat browser-only demo authentication and local storage as prototype-only, not production security.
- Never store plaintext passwords.
- Do not collect PAN, Aadhaar, bank credentials, OTPs, or real financial documents.
- Do not expose secrets in client-side code.
- Validate and sanitize user-controlled input.
- Avoid unsafe HTML injection and insecure dynamic code execution.
- Clearly document that client-side demo data can be modified by the user and is not authoritative.
- If multi-user production support is proposed, stop and document the required trusted backend, server-side authorization, secure sessions, and data protection before implementation.
