# Pland public site

Static site for [pland.ai](https://pland.ai).

## How production deploys

GitHub Pages, legacy build, from `main` at `/`. The `CNAME` file sets the custom domain `pland.ai`. DNS A records point at GitHub Pages (`185.199.108–111.153`); `www.pland.ai` CNAMEs to `willpeak.github.io` and redirects to the apex. Pages enforces HTTPS. The response `server` header is `GitHub.com` (Fastly is GitHub’s CDN). There is no Vercel, Netlify, or Cloudflare project in front of the site.

Pages publishes `main` only, so a pull request has no host preview URL.

`/plaid/redirect` and the Apple App Site Association files are the iOS app’s return path. Leave them in place.

## Page links in Pland's texts

A text from Pland about one page ends with that page's link, `https://pland.ai/open/<page>` (PlandAutomation #1221). The Apple App Site Association files list `/open/*`, so on an iPhone with Pland the link opens the app on that page. The pages are `home`, `financial`, `financial/next`, `spending`, `presents`, `bank` and `meals`, the same list as the app's `PlandOpenLink.swift` and the server's `libs/core/family_text.py`. Each `open/<page>/index.html` is a short page for a phone without the app. Its `<title>` is what the link preview shows under the text. Add a page here only together with the app and the server.

## Waitlist

The form posts JSON to `https://api.pland.ai/waitlist` with `name`, `email`, `household`, and `ios`. The "iPhones at home?" answers submit `yes-all` (Yes, all iPhones), `yes-some` (Some iPhones) or `no` (No iPhones); each starts with `yes` or `no` because the waitlist reads them that way to order invites, and `tests/waitlist_ios.test.mjs` checks it. A saved signup returns `{"ok":true}`. The button stays disabled while that request is in flight. Empty fields and a badly shaped email are checked in the page before anything is sent. Success and failure stay under the form. The homepage follows `prefers-color-scheme`: dark by default, with a light scheme when the device asks for one. Failure copy is a sentence, including a pointer to hello@pland.ai. The address is also linked under the form. Raw error codes from the API are not shown.

The first focus or input in the email field sends one `OPTIONS https://api.pland.ai/waitlist` per page load (#64). The Lambda builds its repository before it routes and answers OPTIONS with 204, so the request starts a cold container while the visitor types, stores no row and uses no rate slot. It is fire-and-forget: its result and errors are ignored, and it is never a POST. `tests/waitlist_warm.test.mjs` checks it.

## Privacy

[`/privacy/`](privacy/index.html). The publisher is Pland. Contact hello@pland.ai.

## HTTPS

GitHub Pages has Enforce HTTPS on (`https_enforced: true` from `gh api repos/WillPeak/pland-site/pages`). The certificate is approved for `pland.ai` and `www.pland.ai` (Let's Encrypt, expires 20 January 2027, renewed by GitHub). `http://pland.ai`, `http://www.pland.ai`, and `https://www.pland.ai` all 301 to `https://pland.ai/`.

## What the pages load

Nunito Sans is self-hosted from `/fonts/` (SIL Open Font License, see `fonts/OFL.txt`). Styles and scripts are same-origin files. There is no analytics, no iframe, and no third-party script, font, or stylesheet.

The waitlist posts to `https://api.pland.ai/waitlist`. `mailto:hello@pland.ai` stays as the contact address and as the fallback when a signup does not go through. There is no analytics, no iframe, and no third-party script, font, or stylesheet. The site itself has no server of its own; the app's planning runs on Pland's Mac (see the privacy page). `/plaid/redirect` is the iOS return path: a same-origin page with a `pland://` link, not a network API.

## Content security policy

Every HTML page sets this in a meta tag, plus `referrer` of `strict-origin-when-cross-origin`:

`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.pland.ai; form-action 'self' mailto: https://api.pland.ai; base-uri 'self'; object-src 'none'; frame-ancestors 'none'`

`frame-ancestors` is included and then ignored. Browsers do not honor `frame-ancestors`, `report-uri`, or `sandbox` in a meta tag, so this does not stop the site being framed.

## Headers GitHub Pages cannot set

These stay residual risks. Pages does not offer custom response headers, and the live responses do not send them:

- `Content-Security-Policy` as a header. The meta policy covers documents only. It does not cover non-HTML responses, and it cannot enforce `frame-ancestors`.
- `X-Frame-Options`. With `frame-ancestors` ignored, another site can frame these pages.
- `Strict-Transport-Security`, including HSTS preload. HTTPS is enforced by a redirect, not by HSTS, so a first request can still be intercepted.
- `Permissions-Policy`.
- `Referrer-Policy` as a header. The meta tag covers documents; other file types do not get it.
- `X-Content-Type-Options`.
- `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `Cross-Origin-Embedder-Policy`.

Pages also sends `Access-Control-Allow-Origin: *` on the documents.

## Positioning

The site presents Pland as a personal agent, not a household or family planner (#62). The hero, the meta, og and twitter descriptions and `/why/` lead with the three dials, closed loops (measure the dials, plan the week, read them again) and one goal aligned with whole health. Household features stay as features, such as kids' practice and Pland Bank. `tests/personal_agent_framing.test.mjs` checks that the old household leads are gone.

## Why essay

[`/why/`](why/index.html) is the essay "Autonomy needs a compass", signed Pland, in the privacy page's `.prose` style. The homepage's Why Pland section links to it. Neither it nor any other page carries a founder name, byline, personal link or employer; `tests/why_essay.test.mjs` checks that. Every fact in it is one the homepage already states.

## X account and crawlers

The homepage, the privacy page and `/why/` carry `twitter:site` = `@Planddotai`, so shares of pland.ai credit the product account, and their footer links to https://x.com/Planddotai. Only the product account is linked: no personal X, founder name or LinkedIn, and no `twitter:creator`.

`robots.txt` allows every crawler and names `https://pland.ai/sitemap.xml`. The sitemap lists `/`, `/privacy/` and `/why/`; add a page there when it is published, and update its `lastmod` when the page changes. `open/` and `plaid/` pages are not listed.

## Icon and share card

The site icon is the Pland logo, a three-colour dial around an orange P: `favicon.ico` (16, 32 and 48 px), `favicon-32.png`, `icon.svg`, `apple-touch-icon.png` (180 px) and `icon-512.png`. The homepage and the privacy page link them in `<head>`; the pages under `open/` and `plaid/` are protected, and browsers there fall back to `/favicon.ico`.

`og-v3.png` (1200×630) is the share card. The homepage's and `/why/`'s `og:image` and `twitter:image` point at it, and their image alt text reads "Pland. Healthier, Wealthier, Happier. An agent for your week, steered by financial, physical and mental health." It is `og-v2.png` with one change: the subhead now reads "An agent for your week, steered by financial, physical and mental health.", so a link preview says Pland is an agent. `scripts/og_v3.py` redraws only that subhead on `og-v2.png` (Pillow and the macOS SF font). `tests/test_share_card_v3.py` pins its sha256 and checks that only the subhead rows differ from `og-v2.png`. Each new card gets a new filename because X caches link cards by image URL.

`og-v2.png` is the approved banner-style card: the same design as the Pland profile banner on X, with the logo and "Pland", "Healthier. Wealthier. Happier.", the app's three dial rings, and "Your financial, physical and mental health, planned every week." It is a fixed image; `tests/test_share_card_v2.py` pins its sha256. The protected pages under `open/` still reference it, so it stays.

`og.png` is the earlier card, kept because old links and the protected pages under `open/` still reference it. `scripts/og.py` draws it: the logo mark beside the wordmark, the tagline "Healthier, Wealthier, Happier.", "Three dials: physical, mental, financial." and the three rings. It needs Pillow and static Nunito Sans TTFs in `OG_FONTS` (default `/tmp/fonts`), which can be instanced from `fonts/nunito-sans-latin.woff2` with fontTools.

Tests: `python3 -m unittest discover tests` (standard library only) and `node --test tests/*.test.mjs`. The gate needs a Node test that fails without the change for anything that is not page copy, styles or images, `sitemap.xml` included.
