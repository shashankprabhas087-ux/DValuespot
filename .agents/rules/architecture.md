---
trigger: always_on
---

# Architecture Rule

- Follow the architecture documented in `docs/SYSTEM_ARCHITECTURE.md`.
- Separate UI components, feature workflows, domain logic, data access, and shared utilities.
- Keep financial calculations in pure, testable domain functions, not React components.
- Use one source of truth for wallet, holdings, orders, and transactions.
- Avoid circular dependencies and duplicated business rules.
- Inspect existing files before creating alternatives.
- Do not add backend services or packages without documenting the need and trade-offs.
