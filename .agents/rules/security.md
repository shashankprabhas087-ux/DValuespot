---
trigger: model_decision
description: Apply when implementing authentication, account data, storage, forms, user data, or external services.
---

# Security Rule

- Treat browser-only demo authentication and local storage as prototype-only, not production security.
- Never store plaintext passwords.
- Store optional supporting files only in the authenticated, private Supabase vault. Never collect bank credentials or OTPs in the application. Keep identity verification and brokerage outside the upload flow.
- Do not expose secrets in client-side code.
- Validate and sanitize user-controlled input.
- Avoid unsafe HTML injection and insecure dynamic code execution.
- Clearly document that client-side demo data can be modified by the user and is not authoritative.
- Use Supabase session verification and owner-scoped storage policies for cloud accounts. Keep the browser-only paper state separate from access control and private files.
