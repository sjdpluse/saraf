# Repository agent instructions

## Scope
This repository contains Pakat and shared Saraf/Telegram code. Pakat's website production branch is `feat/public-saraf-website`. These product-design requirements apply to Pakat work (including related backend and admin), not to unrelated Saraf or Telegram functionality.

**Before any Pakat design, copy, UI/UX or development task, read [Pakat Experience System](docs/pakat-experience-system.md) in full.** It is the canonical normative guide. Do not treat its examples as authorization for unrelated work. Read the current implementation and any applicable nested instructions. If the guide is absent on a legacy branch, retrieve it from the Pakat production branch before modifying Pakat.

## Non-negotiable summary
- Simplicity · Speed · Trust · Delight. Borrow principles from Apple, Google, Shopify, Divar and UXPeak; never clone a brand or create a generic AI template.
- Define the user's goal, primary action, meaningful benefit, friction, and success criteria. Value before commitment; truthful behavioral UX and concise Afghan Dari copy. Never hide fees, risks, data use or actual consequences. Never fabricate social proof or metrics.
- Preserve approved palette, typography, RTL/LTR handling, compact responsive layouts, and current navigation. Reuse `webapp/site/pakat-tokens.css`, `webapp/site/typography.css` and existing components. No extra decorative color panels, gratuitous cards or unrequested redesigns.
- Design for touch and keyboard, accessible focus, real loading/empty/error/success states, recoverable failures and slow networks. Avoid hover-only interactions and unnecessary permissions.
- Read relevant code, dependencies and tests before changing anything. Fix root causes; preserve user data, authorized behavior, API contracts, website/Telegram separation, auth, RLS and least privilege. Do not expose secrets or alter finance, staff roles, schema or production deployment outside the authorized task.
- Verify changes with relevant tests/build and browser checks when applicable. Clearly distinguish mock tests, live checks and physical devices; never claim success or deployment without evidence.
- In the final report: actual changes, tests, preservation, assumptions, blockers and active deployment status when applicable.

Use the guide's acceptance checklist for every applicable PR. If a product decision conflicts with this guide, follow the latest explicit owner decision and update the guide when that decision permanently changes the standard.
