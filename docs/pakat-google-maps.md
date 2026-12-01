# Pakat Google Maps setup

The public website uses Google Maps JavaScript API when the Cloudflare Pages production environment variable `GOOGLE_MAPS_API_KEY` is configured. This is a browser-visible key: restrict it to Maps JavaScript API and the exact authorized website HTTP referrers (e.g. https://pakataf.pages.dev/* and https://pakat.af/* after domain activation). Enable billing and configure project quotas before enabling; this change does not create a Google Cloud project, enable billing, or add a key. No key should be committed.

Without a key, or if Google Maps cannot initialize, the existing MapLibre / Leaflet fallback remains available. GPS is only requested when the seller chooses to add an optional listing location; coordinates are not written until the listing is saved.

Google Maps JavaScript API: https://developers.google.com/maps/documentation/javascript/get-api-key
