# karaex

Cloudflare Pages serves `https://karaex.pages.dev` from branch `feat/public-saraf-website`. Build from the repository root with `npm ci --prefix webapp && npm --prefix webapp run build:website`. Publish `website-dist`. The Telegram Mini App has a separate entrypoint and release workflow.

Public markets use the read-only `saraf-website-market` Edge Function. The website displays retrieval time in Asia/Kabul. Each unavailable source is identified separately. The reference rate, the Sarai Shahzada buy/sell pair and Saraf's local quote use the existing unit and spread rules.

Customers can register and sign in with email and password inside Karaex. Only the project's publishable key is used by the browser. The website gateway verifies the access token with Supabase Auth and resolves the authenticated UUID to a unique ledger ID reserved for website customers. Apply `20261129_karaex_website_accounts.sql` before deploying the gateway. Matching email, name or phone never links a website user to a Telegram customer's orders or KYC. Customers can still access existing bot orders with the optional Telegram Login. For that option, register the exact website origin under the bot's allowed URLs in BotFather.

The browser stores a short-lived access token in tab session storage and clears it at expiry or logout. The gateway checks each authenticated request and routes orders through the canonical pricing, KYC, risk and order handlers. A website customer can download the issued card from order details. Admin reporting uses the existing delivery flow.

Deploy `saraf-website` and `saraf-website-market` from the repository root. The gateway performs its own authentication. The market function is read-only and includes its local import map.
