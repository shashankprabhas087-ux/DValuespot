---
name: authentication
description: Implement the prototype's demo sign-up, login, logout, account profile, and simulated account onboarding. Use when implementing demo registration, login, profile, route gating, or demo account creation.
---

# Authentication Skill

## Use when
Implementing demo registration, login, profile, route gating, or demo account creation.

## Inspect first
- `docs/SYSTEM_ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `.agents/rules/security.md`

## Prototype constraints
- This is not production authentication.
- Do not collect PAN, Aadhaar, bank details, OTPs, or real financial documents.
- Do not store plaintext passwords.
- Clearly explain local/browser-only limitations.
- Do not imply a real Demat account is created.

## Procedure
1. Define a minimal demo user model.
2. Validate name, email, and password fields.
3. Use a safe prototype auth approach appropriate to the chosen stack; never store plaintext passwords.
4. Keep session state and demo account state separate.
5. On demo account creation, allocate the documented virtual balance once.
6. Protect demo-only routes at the UI level and document limitations.
7. Test registration, login, logout, refresh, and invalid inputs.

## Completion checklist
- [ ] Forms validate
- [ ] Password is not stored in plaintext
- [ ] Demo account is labelled
- [ ] Initial virtual balance allocated once
- [ ] Logout clears session
- [ ] Limitations disclosed
