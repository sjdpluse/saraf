# karaex

The Vercel project name is `karaex`. Vercel builds the website from the **repository root** on the website branch. The root `vercel.json` installs the existing webapp dependencies, runs `npm --prefix webapp run build:website` and serves `website-dist`. The Telegram Mini App has its own entrypoint and release workflow.

Public markets use the read-only `saraf-website-market` Edge Function. The website displays retrieval time in Asia/Kabul. Each unavailable source is identified separately. The reference rate, the Sarai Shahzada buy/sell pair and Saraf's local quote use the existing unit and spread rules.

To enable browser sign-in on a new production address, open **@BotFather → @sarafiaf_bot → Login Widget → Allowed URLs** and register the exact HTTPS website origin. Only register domains controlled by Saraf. The Telegram JS login popup requests profile and messaging permission. The public client ID comes from the website gateway. No client secret, bot token or Supabase key is required on Vercel. If BotFather issued a separate client ID, configure `SARAF_WEBSITE_CLIENT_ID` on Supabase.

`saraf-website` verifies the Telegram OIDC token, issuer, audience, expiry and signed Telegram profile ID. The browser retains its token in memory. The gateway exposes only customer functions. Each stablecoin order goes through Saraf's existing customer, pricing, risk, order and card handlers. The original Mini App continues to authenticate using its own signed initData. Website deployments require the two website Edge Functions from the same revision. Deploy using the Supabase CLI from the repository root with custom authentication enabled (`--no-verify-jwt`). The market function includes its local import map and the shared read-only Telegram modules.
