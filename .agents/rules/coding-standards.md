---
trigger: always_on
---

# Coding Standards

- Use TypeScript with strict settings.
- Prefer explicit types for domain objects and function inputs/outputs.
- Avoid `any`; use `unknown` plus validation when data is untrusted.
- Use clear, consistent naming and small functions.
- Keep UI components focused and reusable.
- Handle errors explicitly; never swallow errors silently.
- Validate form and API boundaries.
- Use accessible labels, keyboard support, and semantic HTML.
- Do not commit secrets, tokens, or private credentials.
- Run available lint, typecheck, tests, and build commands after changes.
