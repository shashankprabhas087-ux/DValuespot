---
name: frontend-design
description: Design and implement consistent, accessible, responsive ValueSpot fintech interfaces. Use for pages, layouts, components, charts, forms, and visual polish.
---

# Frontend Design Skill

## Use when
Creating or modifying any ValueSpot screen, shared component, navigation, responsive layout, or visual state.

## Inspect first
- `AGENTS.md`
- `.agents/rules/ui-design.md`
- `docs/UI_UX_GUIDELINES.md`
- Existing components and design tokens

## Procedure
1. Identify the user task and page context.
2. Reuse the existing design tokens and components.
3. Build semantic, accessible markup.
4. Support loading, empty, error, disabled, and success states.
5. Make the layout responsive.
6. Verify keyboard interaction and visible focus.
7. Test the page at desktop and mobile widths.

## Standards
- Prefer composition over giant components.
- Keep page-specific components near their feature when the project architecture supports it.
- Use consistent labels, currency formatting, dates, and number formatting.
- Do not use color alone to communicate gain/loss or status.
- Every button, link, menu, and tab must have a real action.

## Avoid
- Copying Groww branding or exact assets.
- Placeholder controls that look functional.
- Fake live-data badges.
- Unnecessary animation or excessive gradients.
- Inconsistent chart colors or formatting.

## Completion checklist
- [ ] Reused design tokens
- [ ] Responsive
- [ ] Accessible labels and focus
- [ ] All controls work
- [ ] Empty/error/loading states exist
- [ ] Browser checked
