# Pakat Experience System (PES)
**Normative product, design and implementation standard · v1.0 · 2026-12-04**

This is the canonical specification for Pakat. Apply it to all website UI, UX, copy, customer journeys, seller tools, administration, and related engineering. Read the current implementation before applying this document. It governs how an authorized task is executed; it is not a backlog authorization to implement every example or future idea.

**MUST / MUST NOT** are requirements. **SHOULD** is the default unless a specific, documented trade-off justifies a different choice. Examples are illustrative, not claims of existing functionality. A newer explicit product-owner decision overrides an older example; update this document when an approved permanent standard changes. Never silently override an approved requirement.

## 1. Purpose and identity

Pakat (پاکت) is an independent Afghan digital marketplace, not a copy of Divar, Shopify, Apple, or any other product. The mission is to make it easier for buyers to discover relevant goods and services and for sellers to find customers and build a credible storefront.

- Brand: **Pakat / پاکت**.
- Slogan: **ویترین دیجیتال شما / Your Digital Showcase**.
- Brand domain: pakat.af; use the actual deployed canonical URL in implementation until domain migration is verified.
- Four non-negotiable pillars: **Simplicity · Speed · Trust · Delight**.
- Primary audience: Afghanistan, with RTL Dari, variable literacy, inexpensive phones, limited bandwidth, intermittent connectivity, and diverse provinces. Do not stereotype users or assume a fast connection.
- Product quality is not decoration. It is successful task completion, comprehension, reliability, and willingness to return.
- Competitive advantage is a hypothesis to validate, not a claim that competitors lack UX or that a redesign guarantees market success.

### Reference philosophy (principles, never visual cloning)
| Reference | Apply | Do not imitate |
| --- | --- | --- |
| Apple | Precision, proportion, restrained hierarchy, high perceived quality, consistent interactions, attention to small details | Luxury decoration, huge marketing heroes, unnecessary motion |
| Google | Findability, responsiveness, accessibility, predictable controls, clear feedback | Unnecessary complexity or an unrelated Material UI skin |
| Shopify | Merchant productivity, well-ordered information, progressive disclosure, real previews and clear conversion journeys | Enterprise complexity for a simple listing or copying its checkout wholesale |
| Divar | Frictionless discovery, local relevance, quick listing and communication | Iranian localization, exact layouts or proprietary assets |
| UXPeak | Behavioral UX, purposeful placement, useful CTA copy, decision clarity and conversion-aware design | Manipulation, unsupported psychological claims or deceptive urgency |
| Pakat | Original, local, trustworthy experience, lightweight on Afghan networks | Generic AI-generated template aesthetics |

Reference resources may inform decisions. Verify the relevant screen, context and evidence when doing specific research; do not invent a screenshot or attribute an unverified claim to a reference.

## 2. Behavioral UX and conversion ethics

Design for the user's actual intent, not for the maximum number of clicks or account creations. For every new or revised journey, name the user, task, desired outcome, benefit, barrier, and observable success metric.

| Principle | Required application |
| --- | --- |
| Value before commitment | Show useful inventory, price and relevant details before requiring sign-in. Preserve access rules for private contacts and transactions. Explain why membership is required at the point of need. |
| Cognitive fluency | Use familiar words, consistent placement, plain hierarchy, predictable interactions and short meaningful copy. |
| Hick's law | Reduce redundant decisions and group related choices. Keep legitimate alternatives available. |
| Fitts's law | Put important controls near the object/action; use large touch targets and sufficient separation. Never make destructive or cancel actions inaccessible. |
| Progressive disclosure | Put secondary filters, advanced settings and details in contextual popovers, drawers, or sheets; keep critical information visible before commitment. |
| Goal-gradient effect | Show actual steps completed and remaining when useful; avoid fake progress or artificially extended flows. |
| Endowment effect | Allow a real editable draft and live preview of the seller's listing or storefront where appropriate; preserve work on recoverable failure. |
| Social proof | Show verified counts, reviews, availability or activity only if backed by actual data and relevant consent. Never fabricate users, sales, testimonials, badges or demand. |
| Positive framing | Lead with what the user gains, then show the real action and relevant conditions. |
| Visual hierarchy | Make the next useful action unmistakable without suppressing alternatives, costs or risks. |
| Aesthetic-usability effect | Use coherent typography, spacing, alignment and feedback to improve perceived ease; verify actual ease with tests. |
| Feedback loops | Immediately acknowledge actions, distinguish pending/success/failure, and offer a concrete next step. Do not claim success before persistence is confirmed. |

**Persuasive design must be truthful and autonomy-preserving.** Do not exploit anxiety or conceal financial, personal, security or privacy consequences. No forced consent, misleading CTA, confirmshaming, hidden fee, fake countdown, artificial scarcity, trick checkbox, deceptive social proof, difficult cancellation, unauthorized location collection or disguised ad. The user must know the exact material commitment before they act. Never imply guaranteed sales or earnings from promotion.

## 3. UX Writing and information architecture

Use fluent Afghan Dari for interface copy, short and natural rather than mechanical, with English technical/brand terms when they help. Use English digits consistently in UI, accept and normalize Dari/Persian numeric input. Use Afghan month names and Kabul timezone when applicable. Keep RTL layout and correct LTR isolation for IDs, URLs, codes and prices. Use familiar terminology (اعلان، دالر، ولایت، جورآمد); avoid importing Iranian labels verbatim.

- Every screen has one primary user goal and a clearly dominant action. Secondary actions remain discoverable. Use action verbs and concrete objects; state the result, not internal implementation.
- Value-led copy is suitable for discovery/marketing; execution buttons must describe exactly what they do. Never make a request, paid purchase or final submission sound like a free preview.
- Short headings, useful microcopy next to the affected control, and precise validation messages. Do not repeat the heading in a subtitle or add filler like “welcome to a seamless experience.”
- Preserve meaningful terms and approved labels; do not rename every button for novelty. Use language appropriate to the actual state, not always a motivational sentence.

| Context | Recommended copy (examples, use only when true) |
| --- | --- |
| Home seller invitation | فروش را آغاز کنید |
| Final publish action | نشر اعلان |
| Listing edit save | به‌روزرسانی اعلان |
| Search placeholder | دنبال چه می‌گردید؟ |
| Photos | کالای خود را به نمایش بگذارید |
| Store creation | ویترین خود را بسازید |
| Account invitation | به بازار پاکت بپیوندید |
| Actual account submit | ساخت حساب / ورود |
| Contact reveal | اطلاعات تماس / تماس با فروشنده (according to the actual operation) |
| Boost value | دوباره در معرض دید خریداران قرار بگیرید |
| Boost CTA | بالابردن اعلان |
| Featured value | اعلان خود را از سایر اعلانات متمایز کنید |
| Featured CTA | ویژه‌کردن اعلان |
| Pending promotion | درخواست ثبت شد؛ در انتظار بررسی |
| Owner empty listings | اولین اعلان خود را منتشر کنید |
| Buyer empty search | اعلانی با این مشخصات پیدا نشد؛ فیلترها را تغییر دهید |
| Failure | State what failed, preserve input and offer a specific retry |

## 4. Visual design system

Canonical tokens and typography: `webapp/site/pakat-tokens.css`, `webapp/site/typography.css`, and `docs/pakat-typography.md`. Reuse these and existing components; inspect CSS specificity and layout interactions. Do not introduce a second global design system, random palette or competing font family.

- Brand orange #EA3815; the existing darker action token #B92E14 can be used for accessible primary actions. Navy #153B80; main text #102A43; surface #FFFFFF; background #F7F9FC; muted text #64748B. Secondary blue #0898F8, green #58B808, turquoise #088898 are functional accents, not mandatory fills. Use semantic success/error/warning/info tokens, with text and icon cues independent of color. Verify contrast; brand orange alone is not guaranteed accessible for small white text.
- Peyda for Dari, Google Sans for Latin and English digits; local fonts, real weights 400/500/700 for Peyda, variable Latin where supported. Maintain consistent font behavior across routes and legacy CSS imports. Provider-owned map labels may keep native fonts.
- Keep the owner-approved orange gradient marketplace welcome banner unless explicitly asked to change it. Do not add decorative gradients elsewhere, saturated finance hero banners, blue selection washes, colored icon tiles, glassmorphism, heavy shadows, excessive pill shapes, oversized headings, artificial dashboard widgets or ornamental cards. A card must serve a purpose; use grouped spacing, dividers and alignment when a card is unnecessary.
- Consistent icons (existing icon family or compatible SVG stroke/weight). Unfilled icons and clear selected states by underline, border, weight or neutral surface. Avoid emoji as navigation glyphs; retain necessary status/category cues.
- Use restrained, consistent spacing and radius; compact but readable typography and whitespace. Keep action placement stable; do not move navigation when search expands. Use reduced-motion support and subtle animation only when it explains state change.
- Preserve local branding and approved logo/watermark conventions; no replacement of logos, assets or labels without explicit approval.
- Follow actual content; avoid copied component showcases, default AI-generated landing page patterns, generic “feature” grids, excessive centered marketing text, uniform cards with no meaningful hierarchy, and unrequested redesigns of adjacent pages.

## 5. Journey requirements

### Seller membership and storefronts

- Public listings remain free. A branded seller storefront is available only while the seller has an active paid membership.
- The seller membership is **250 AFN per month** and includes storefront setup, hosting and its dedicated link. Explain this price and what it covers before the seller submits payment.
- Membership activation and monthly extension require confirmed payment. Never imply automatic renewal.
- The Boost member discount is controlled by Pakat management. Show the current discount and final payable amount before the payment action.
- When membership expires, explain that the storefront and purchase-request eligibility pause; existing public listings remain available.


| Surface | Primary outcome and guardrails |
| --- | --- |
| Home / discovery | Relevant listings quickly. Keep inventory prominent; preserve the approved banner, existing workspace rail/drawer and category affordances unless specifically tasked to change them. Search in header, expands on desktop hover/focus/click; touch has direct tap alternative. No large permanent search/filter card. Contextual filters anchored on desktop, mobile sheet; retained search, category and applied filters in URL; back navigation works. |
| Listing detail | Understand actual item, price, photos, description, province, seller and contact options. Preserve gallery, share, saved/like and reporting where implemented. Desktop photo left/details right; mobile prioritizes content. Contact values only after authenticated server authorization; never hide public values only via CSS. |
| Listing studio | Make first publish easy. Clear required vs optional fields; live preview, up to existing photo limits, useful errors, no needless CAPTCHA or steps. Preserve draft during recoverable failures, upload status, cancellation and final publish outcome. |
| Account / onboarding | Value first, one understandable choice, minimal necessary data. Preserve Telegram/email authentication, secure persistent sessions, explicit logout, safe return to the intended action. Do not reintroduce removed financial KYC. |
| Seller profile/store | Genuine seller identity and showcase, clear editing, preview and shareable URL; preserve owned data, saved listings, messages and current functionality. |
| Purchase/contact/messages | Let buyer and seller coordinate safely, with clear status and confirmation. Preserve in-site request/acceptance and chat workflow where present. Do not promise guaranteed delivery/payment or imply escrow if not implemented. |
| Promotions | Explain Boost/Featured benefits before selection. Boost = one bump in latest order without falsifying original publication time. Featured = distinct marker for disclosed duration (original default seven days) and actual placement as implemented; do not claim pinned position, guaranteed views or sales unless implemented and measured. Show true price, duration, terms, approval/payment state before final action. Keep existing backend logic and current tariff/approval decisions; future pricing/payment automation requires explicit scope. Show pending, approved, rejected and expiry accurately. |
| Admin | Prioritize queues, context, safe actions, permissions, feedback and auditability. Staff access must be checked server-side. Do not grant, broaden or hardcode privileged roles without explicit authorization. |
| Financial markets | Keep a single Markets group for FX, gold/silver, converter. Neutral surfaces, transparent icons, subtle active indicators; last receipt timestamp at end or collapsed; no prominent refresh icon. Preserve source distinctions, units, missing/stale rate states and existing automatic refresh. Mobile FX row opens calculator sheet; desktop calculator beside table. No fabricated prices or calculations. Do not reintroduce retired history/crypto/USDT/USDC/JustMarkets/financial order and KYC website routes. Current marketplace purchase requests are distinct from retired financial orders. |

These requirements describe approved direction, not an assertion that every ideal behavior or future feature is already implemented. If an existing gap lies outside the task, report it instead of silently expanding scope.

## 6. Interaction, accessibility and performance

- Target WCAG 2.2 AA. Ensure keyboard navigation, visible focus, semantic controls and landmarks, meaningful accessible names, correct labels, usable contrast, status announcements and non-color state indicators. Preserve focus on modal close; modal must trap focus appropriately, dismiss via Escape and a visible control, and restore scroll lock. No hover-only action. Aim for 44×44 CSS px touch controls (or adequate spacing); don't shrink actions to achieve density.
- Responsive design is behavioral, not just a narrower desktop layout. Validate 320/360/390 CSS px mobile, tablet and 1200+ desktop; no horizontal overflow except intentional scroll regions. Test RTL, long Dari strings, zoom, touch, reduced motion, slow network and empty/loading/error/success states. If physical-device access is unavailable, state it.
- Keep JavaScript and network calls proportional to value. Use lazy loading/code splitting, existing optimized image pipeline (WebP, appropriate thumbnail/display size), stable aspect ratios, skeletons matching real layout, request cancellation, pagination, bounded inputs and graceful retries. No gratuitous libraries, synchronous heavy work or always-on trackers.
- Measure rather than guess. Prefer LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile as performance objectives; do not assert production compliance from one synthetic test. Keep slow connections usable even if targets cannot be met.
- Preserve Google Maps integration and existing explicit location consent; request precise location only when useful and user-authorized, retain manual choice/fallback. Don't demand unrelated permissions for conversion.
- Security and privacy are not negotiable: validate input on server; enforce ownership, authorization, RLS and least privilege; preserve session integrity, no secrets in frontend/repo, no unauthorized API changes. No exposing contact data, financial data or private messages in public payloads, logs or analytics. Preserve real-time consistency, idempotency and existing error contracts.

## 7. Outcome measurement (future instrumentation only with approval)

Track meaningful outcomes, not cosmetic changes or raw clicks. Define baseline, denominator, time window and data quality; separate observed results from hypotheses. Examples:

| Metric | Operational definition |
| --- | --- |
| Activation | New eligible users who complete a defined first value action / eligible new users in a stated cohort |
| Listing conversion | Successfully published listings / eligible listing-start sessions (define deduplication) |
| Time to first listing | Time from eligible first start to first confirmed publication; report median and distribution |
| Contact conversion | Unique eligible listing-detail viewers who initiate a real contact/request / unique eligible detail viewers |
| Retention | Percentage of a stated cohort returning for a meaningful action within a stated period |
| Promotion conversion | Sellers who activate a confirmed promotion / eligible sellers who view the promotion offer |
| Guardrails | Errors, abandonments, abuse reports, accidental actions, accessibility failures, latency and data usage |

For each experiment specify hypothesis, primary metric, guardrails, event definitions, comparison method and limitations. No fake metrics, arbitrary uplift promises or declaring a winner without sufficient evidence. Do not install analytics, collect PII, fingerprint, or transmit data to third parties merely because this guide mentions measurement. Obtain scope/consent and preserve user privacy. Fix task-blocking defects before cosmetic A/B tests.

## 8. Engineering workflow and definition of done

1. **Inspect:** read root agent instructions, this guide, current branch, nearby components, tokens, route/API contracts, tests and actual states. Identify the root cause; check whether another change already resolved it. Preserve existing user-approved features and data.
2. **Define:** identify the exact user task, primary outcome, CTA, friction, failure/recovery states, assumptions, constraints and acceptance criteria. Choose the smallest coherent implementation. Do not redesign other screens or change architecture, product policy, pricing or authentication without authorization.
3. **Build:** reuse components/tokens; keep website styles isolated from Telegram Mini App. Keep server validation and permission boundaries. Avoid duplicated business logic, placeholder UI and fake working buttons. Use accessible semantics and mobile-specific interactions when needed.
4. **Verify:** inspect before/after UI in real browser when available; test both mobile and desktop, keyboard/touch, loading/empty/error/retry/success, state/navigation persistence, permissions and meaningful regression tests. For visible design changes, visual inspection is required to claim visual verification. Run relevant existing test suites and website build. Mock tests are not live API or real-device tests. Record what actually ran and any limitations; never claim deployment from a queued build.
5. **Deliver:** report what changed, why, what stayed intact, evidence/test outcomes, assumptions, risks and remaining work. If publishing, verify the active deployment commit and status. If blocked, deliver what is verified and state what is not. Do not report unfinished placeholders as complete.

### Quick acceptance gate (every applicable PR)
- [ ] User goal and conversion hypothesis are clear; action/placement serves that goal.
- [ ] Approved brand, token, typography, language and interaction conventions preserved.
- [ ] CTA text accurately describes the action and material terms; no manipulative pattern.
- [ ] Mobile, RTL, keyboard, focus, contrast and relevant states are validated.
- [ ] Existing functionality, permissions, contracts and user data preserved.
- [ ] Performance measured where relevant; no unjustified assets, requests or dependencies.
- [ ] Applicable tests/build executed and results reported; no unverified live claims.
- [ ] Scope, trade-offs, unresolved items and actual deployment state disclosed.

## 9. خلاصهٔ الزام‌آور برای توسعه‌دهنده

پاکت باید برای خریدار یافتن اعلان و برای فروشنده یافتن مشتری را آسان کند. زیبایی هدف نیست؛ نتیجهٔ قابل سنجش، سرعت، اعتماد و کیفیت تجربه هدف است. اصول Apple، Google، Shopify، Divar و UXPeak را به شیوهٔ مستقل و متناسب با افغانستان به کار ببر. متن هر تکمه باید منفعت و عمل واقعی را روشن کند؛ هزینه، رضایت، دسترسی و خطر را پنهان نکن. از پالت مرکزی و فونت‌های موجود استفاده کن؛ عناصر اضافی، رنگ‌های تزئینی، کارت‌های تکراری و طرح‌های کلیشه‌ای AI را وارد نکن. قبل از تغییر کد، منطق و وابستگی‌ها را بررسی کن و پس از آن با تست واقعی مرتبط اعتبارسنجی کن. بدون دستور صریح، دامنهٔ کار را گسترش نده و امکانات قبلی، امنیت، دیتابیس و ربات تلگرام را آسیب نزن. هیچ نتیجه، آمار، تست یا انتشار را جعل نکن.

This standard evolves only through explicit product decisions and verifiable evidence.
