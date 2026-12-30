/* Usage Tracker — v0.37.0
 * v0.37.0: Finishing a product offers to start the next unopened one from inventory.
 * v0.36.1: Two open units running low remind again (undoes v0.27.8), readable iPhone status bar, home-screen help on phones and tablets only, darker control outlines, 44px card buttons.
 * v0.36.0: Per-product expected lifespan (`reminderDays`) replaces the learned type average, so a type with too little finished history can still warn.
 * v0.35.0: Save draft - a half-filled Add product form can be kept for later, in its own drafts store, never in `products`.
 * v0.34.0: Add-to-home-screen help that works on every browser - a Settings section plus a dismissible first-visit tip, with real iOS steps.
 * v0.33.0: Edge-to-edge on an iPhone home screen (safe-area insets) + WCAG AA contrast fixes for muted text and the active badge.
 * v0.32.0: ASIN "Look up" fills the form from a product you've tracked before; an ASIN/Amazon URL pasted into the UPC box reroutes itself.
 * v0.31.1: Row action buttons anchor left so rows missing the History button no longer look indented.
 * v0.31.0: $/unit shows its unit ("$1.67/oz", "$0.067/ct") and per-unit / per-day money scales precision so tiny values stop collapsing to $0.00.
 * v0.30.0: Three configurable month-by-month charts (cost, avg $/day, avg lifespan) with line/area/bar + 6M/12M/24M/All switchers; prefs sync per chart.
 * v0.29.0: Bundle "create all N at once" — one product per unit, auto-numbered 1..N under a shared bundle, #1 active and the rest inventory backups.
 * v0.28.1: Fix the "what's new" unread dot floating far right of the version number (version button was stretching to the heading width).
 * v0.28.0: Amazon ASIN field (revealed when store is Amazon) → direct amazon.com/dp/{ASIN} reorder link; accepts a pasted URL; auto-filled from UPC lookup.
 * v0.27.8: Reorder reminders return once you're down to your last unit of a type (was: silenced whenever any backup existed).
 * v0.27.7: Brand logo / product image moved to its own table column so thumbnails and names each align in a clean vertical strip.
 * v0.27.6: Table name cell — brand logo stays left of a wrapping title (flex row) instead of stacking above it.
 * v0.27.5: Privacy / Terms / Disclaimer page + 404 page version refresh + footer link.
 * v0.27.4: Help "?" button now reads as a button instead of a stray glyph (visible border + tinted bg).
 * v0.27.3: Suppress reorder reminders when the same product type is sitting in inventory.
 * v0.27.2: Fix mobile horizontal scrollbar caused by the pre-tax toggle.
 *   The v0.25.1 unified-toolbar rule pinned `.display-controls` to
 *   `flex-shrink: 0` so the search bar couldn't squeeze it on desktop.
 *   That pin broke mobile: when the pre-tax toggle's label "Show
 *   pre-tax prices" plus the track were wider than the viewport, the
 *   section insisted on intrinsic width and triggered a page-level
 *   horizontal scrollbar. Mobile override: let `.display-controls`
 *   shrink, let `.pretax-toggle` wrap internally, and let the label
 *   break on words/anywhere if needed. Label now wraps to a second
 *   line below the track instead of pushing past the right edge.
 * v0.27.1: Trend banner is now clickable. The "Trend" panel at the top
 *   of the page used to be a plain text statement; clicking it now
 *   opens a detail modal listing the products that make up the trend.
 *   Each INSIGHT_GENERATOR returns {text, kind, payload} (was just a
 *   string), and openTrendDrillDown routes by kind:
 *     - topSpend / topPerDay → list products in that category with
 *       allocated cost / $/day respectively
 *     - longestActive → open that specific product's Edit dialog
 *     - recentlyFinished → list products finished in the window, sorted
 *       by end date with duration as the amount column
 *     - inventoryPileUp → list all current inventory items
 *     - cold (educational fact) → no drill-down; banner stays a <div>
 *
 *   showDetailModal extracted from openStatDetail for reuse — same modal
 *   chrome (stat-detail-dialog) supports both stat-tile and trend
 *   drill-downs now. New optional detail-shape fields: amountLabel
 *   (override "$X.XX" with arbitrary text like "92 days" or "$0.05/day"),
 *   subline (override the default "type · date"), hideTotal (skip the
 *   Total bar when the column doesn't meaningfully sum), totalLabel.
 * v0.27.0: User-preference sync across devices. All viewing preferences
 *   that used to live in localStorage only now mirror to Firestore at
 *   `/users/{uid}/meta/uiPrefs`, so signing in on a new browser or
 *   device picks up the same look and feel automatically. Synced fields:
 *   - preTaxMode (Show pre-tax prices toggle)
 *   - density (Comfortable / Compact)
 *   - columns (per-column visibility map)
 *   - currency (selected display currency)
 *   - activityPageSize (Activity log page size)
 *   - changelogLastSeen (unread-dot state on the version chip)
 *
 *   localStorage remains the synchronous backing for instant same-session
 *   feedback + offline fallback. Firestore is the cross-device source of
 *   truth and wins on conflict (cloud applied over local on each sign-in).
 *   First-time users with no cloud doc get their current localStorage
 *   values seeded so the doc starts populated, and subsequent devices
 *   inherit those choices. Demo mode never writes to the cloud (no real
 *   user). saveUiPrefsField() is fire-and-forget — never blocks the UI.
 *
 *   changelogLastSeen uses a loose semver comparison so the NEWER value
 *   wins regardless of which side has it — prevents a stale device from
 *   re-arming the unread dot when sync runs the other direction.
 * v0.26.1: Welcome-seen state moved from localStorage to Firestore at
 *   `/users/{uid}/meta/welcomeSeen` so it follows the user across
 *   browsers and devices. localStorage still gets written for same-
 *   session dedup (instant, no Firestore round-trip needed when
 *   onAuthStateChanged fires twice on a page load), but the cloud doc
 *   is the cross-device source of truth. Migration: legacy users with
 *   `localStorage.usage.welcomeSeen.v1=1` but no cloud doc are treated
 *   as seen, AND a fire-and-forget cloud write seeds the doc so future
 *   devices stay in sync without re-showing the modal. New helpers:
 *   loadWelcomeSeen(uid) (async getDoc + migration fallback) and
 *   markWelcomeSeenInCloud(uid) (async setDoc with merge:true).
 * v0.26.0: Welcome / Help modal. First-time onboarding gate that auto-
 *   opens once on a user's first sign-in (gated by localStorage
 *   `usage.welcomeSeen.v1`). Three sections inside: "Why this exists"
 *   (the problem the app solves), "Getting started in three steps"
 *   (Add → Start → Finish flow), and "Worth knowing" (stat clicks,
 *   email reminders, bundles, demo mode, install). A privacy callout
 *   at the bottom explains where data lives + how to export.
 *   Always reachable afterward via a new "?" Help icon button in the
 *   user-chip toolbar (between user name and the Install / Settings /
 *   Sign-out cluster). Demo mode skips the auto-open since demo users
 *   are already exploring without commitment. Modal marks itself seen
 *   on first open, so manually re-opening via "?" doesn't re-arm the
 *   auto-trigger.
 * v0.25.3: Browser tab title now includes the semver. `document.title`
 *   gets set to `Usage Tracker · v0.25.3` on DOMContentLoaded so the
 *   version shows up wherever the OS surfaces the page title — OS title
 *   bar, tab strip, Cmd/Alt-Tab switcher, pinned tabs. Drives off
 *   APP_VERSION so it stays in lockstep with the header chip and
 *   <meta name="version">. share.html and 404.html keep their own
 *   static titles since they're separate pages without app.js.
 * v0.25.2: Visible "what's filtered" feedback. Clicking a stat tile
 *   (Active / Inventory / Finished) now keeps that tile highlighted in
 *   solid primary blue while the filter is in effect, so the user can
 *   see which group is on screen. A small filter-indicator pill also
 *   appears next to the view-tabs reading "Showing only: Active" (or
 *   Inventory / Finished) with an inline X to clear back to "all."
 *   Tracked tile is intentionally NOT highlighted because filter='all'
 *   is the default state (nothing's been selected). The Total / YTD /
 *   Last 30 days tiles open the drill-down modal — they don't apply a
 *   persistent filter so they don't get a selected state either. State
 *   syncs from `currentFilter` + `currentView` via applyStatSelectedState()
 *   called from setFilter() and setView() plus once on page load.
 * v0.25.1: Unified table toolbar. Filter tabs (All / Active / Inventory /
 *   Finished / Reset) + search bar + display controls (Currency / Pre-tax /
 *   Density / Columns) now share a single horizontal row instead of
 *   stacking on three. Filter tabs sit on the left, search grows to
 *   fill the middle, display controls anchor the right. Wraps cleanly
 *   on narrow widths so mobile still gets a sensible stacked layout.
 *   Frees ~80px of vertical space at the top of the table view.
 * v0.25.0: Layout overhaul + drill-down + demo polish. Five things
 *   shipped together:
 *   1. Clickable stat tiles. Count-based tiles (Tracked / Active /
 *      Inventory / Finished) switch the Table view + apply that filter.
 *      Amount-based tiles (Total spend / YTD / Last 30 days) open a new
 *      stat-detail modal listing each product's contribution to the
 *      total, sorted descending. Clicking a row in the modal opens that
 *      product's Edit dialog. YTD daily cost stays non-clickable (it's a
 *      category-rate sum, not a per-product breakdown).
 *   2. Display controls moved. Currency / Pre-tax / Density / Columns
 *      now live inside view-table directly above the search bar, instead
 *      of at the top of the page. Frees the page top for the stats bar
 *      (the more important UI). Density + Columns stay hidden on mobile
 *      per v0.17.5.
 *   3. Demo banner reworked. Was a soft primary-tinted in-page panel;
 *      now fixed at top of the viewport in solid primary blue with white
 *      text, like a real "you're in a mode" indicator. body.is-demo-mode
 *      adds top padding (44px desktop / 64px mobile) so the fixed banner
 *      doesn't overlay the site header.
 *   4. Demo data fully fictional. DEMO_PRODUCTS no longer references
 *      real consumer brands — replaced with made-up names: FreshGuard
 *      / BrightSmile / ScalpClear / MintGlide / DentalGuard / GumShield.
 *      Reserved UPC range (000000-prefix) for the demo entries so they
 *      can't collide with real products. "Demo user" / card 0000 for
 *      buyer/card fields. Reads as clearly synthetic.
 *   5. Thumb size HTML attrs. Added width/height to the desktop and
 *      mobile thumb img tags so the browser sizes them correctly even
 *      if the SW is serving a stale CSS. Belt-and-suspenders against
 *      the "thumb renders at natural 64px" failure mode.
 * v0.24.1: Two follow-ups to v0.24.0:
 *   1. Mobile card layout: thumb moved out of mc-head (where it sat at
 *      32px stacked above the wrapping title as its own visual block)
 *      and into a new .mc-title-row that puts it inline with the title
 *      at 22px (matches the title's line-height). Reads as part of the
 *      title, not a separate banner. mc-head now just contains the
 *      product-type chip and status pill.
 *   2. Backfill report split by reason. Was "Updated N, skipped M" with
 *      no explanation. Now categorizes M into: "not found in UPC database"
 *      (the actionable signal — manual Brand entry is the fix), "matched
 *      but no new data" (rare; database has the UPC but no brand/image
 *      string for it), and "errors" (network/auth/proxy failures). Skipped
 *      products are also console.groupCollapsed'd with names + UPCs so a
 *      future debug session can spot patterns (typed UPCs, store brands).
 *      Helps clarify the v0.24.0 "I clicked backfill but 15 are still
 *      skipped" case — those are UPCs that genuinely aren't in
 *      UPCitemdb + OpenFoodFacts.
 * v0.24.0: Backfill + logo improvements for products missing brand/image
 *   data. Two fixes for "I clicked Backfill and these products STILL don't
 *   have logos":
 *   1. Backfill now uses `forceFresh: true` on each lookup so cached
 *      misses (UPC was looked up once, came back empty, got cached as
 *      `source: 'miss'`) get retried instead of permanently skipped. The
 *      v0.18.2 backfill honored those cached misses, which meant any
 *      product that lost its first lookup to a rate-limit or network blip
 *      stayed permanently un-backfilled regardless of how many times the
 *      user clicked.
 *   2. brandToDomain got a real punctuation + alias pass. The MVP
 *      heuristic ("Head & Shoulders" → strip ampersand → "headshoulders.com")
 *      didn't match real domains. Now: " & " → "and" before stripping,
 *      apostrophes + periods stripped, hyphens preserved, plus a
 *      BRAND_ALIASES table for the 15 personal-care brands where the
 *      synthesized domain genuinely doesn't match the real site (P&G,
 *      St. Ives, L'Oréal, Oral-B variants, etc.). Logo coverage should
 *      now hit a lot more of the "brand was captured but no logo
 *      appeared" cases.
 * v0.23.2: Pin the demo link to a site footer. Small footer at the
 *   bottom of main-wrap with a "Try the demo →" link so signed-in users
 *   have an easy share-with-a-friend path without hunting through
 *   Settings. Hidden in demo mode (body.is-demo-mode .site-footer) since
 *   the demo banner already pins an Exit link. Auth-gate's existing
 *   "Or try the demo first" link is unchanged.
 * v0.23.1: Plug a privacy leak in the mirror. The v0.23.0 sw.js comment
 *   block named both the primary and secondary repos in prose ("The
 *   mirror workflow in primary/usage copies this file unchanged
 *   to secondary/dev/usage/sw.js"). The existing 3-pass sed scrub only
 *   caught rizzo.cc references — bare account names slipped through.
 *   Two-part fix: rewrote the comment to use generic language (primary
 *   / secondary deployment), AND added pass 4 + 5 to the workflow that
 *   rewrite bare "primary" → "primary" and "secondary" → "secondary"
 *   as defense-in-depth so a future contributor can't accidentally
 *   re-introduce the leak. SHELL_VERSION bumped to v0.23.1 so the SW
 *   re-caches the cleaned-up shell on next visit.
 * v0.23.0: PWA installability. New service worker at `sw.js` enables the
 *   `beforeinstallprompt` event on Chrome / Edge / Android Chrome — those
 *   browsers require an active SW with a fetch handler before they'll
 *   surface the install banner. The SW takes a cache-first strategy for
 *   the same-origin shell (HTML / CSS / JS / icons / manifest), with
 *   passthrough for cross-origin requests (Firebase, Chart.js, FDA,
 *   logo.dev, Apps Script proxy) so live data stays live. SHELL_VERSION
 *   constant in sw.js drives cache invalidation — bumped on each release
 *   that touches the shell. Bonus: ?demo=1 now works fully offline once
 *   the shell is cached, since demo doesn't need network. New "Install
 *   app" button in the user-chip toolbar listens for the deferred prompt
 *   event and surfaces only when the browser deems the app installable
 *   AND it's not already running standalone. iOS Safari users still
 *   add-to-home via the share menu (Safari doesn't fire beforeinstallprompt).
 *   SW registration is deferred via requestIdleCallback so it doesn't
 *   compete with first-paint resource fetches.
 * v0.22.1: Hide the Dashboard tab on mobile. Charts don't render
 *   usefully at narrow widths — six Chart.js canvases compress into
 *   illegible cramped boxes. Hiding the tab also keeps the lazy-loaded
 *   Chart.js bundle (~200KB) from ever fetching on mobile-only sessions.
 *   CSS-only change via `@media (max-width: 720px) { .view-tab
 *   [data-view="dashboard"] { display: none } }`. Desktop is unchanged.
 * v0.22.0: Demo mode via `?demo=1` URL flag. Bypasses Firebase Auth,
 *   loads 10 hardcoded sample products covering Underarm / Toothpaste /
 *   Shampoo / Toothbrush / Floss with a realistic active/inventory/
 *   finished mix and bundle relationships so the dashboard charts +
 *   reorder reminders fire on the sample data. Save / Delete /
 *   saveCustomTypes intercept demo mode to be in-memory no-ops with
 *   a "Demo mode — changes only last for this session" toast. Recall
 *   API check skipped in demo (don't burn quota / pollute UI with real
 *   recalls for fictional products). Body.is-demo-mode + a visible
 *   banner at the top of main-wrap keep the demo state obvious.
 *   "Sign out" button relabels to "Exit demo" and strips ?demo=1 from
 *   the URL on click. Auth-gate page gets a low-key "Or try the demo"
 *   link below the Google sign-in CTA.
 * v0.21.0: Possible-recall alerts (Minimal v1, client-side). New banner
 *   at the top of the page surfaces any open FDA recalls for brands in
 *   the user's tracked products. Architecture: brand-match query against
 *   `api.fda.gov/drug/enforcement.json` per unique brand, filter to
 *   Ongoing/Pending status + <=12mo old, dedupe by recall_number, sort
 *   by severity (Class I → II → III). Results cached 24h in
 *   `usage.recallCheck.v1`. Dismissals tracked in `usage.recallDismissed.v1`
 *   (Set of recall_numbers, persists across reloads). Brand-only matching
 *   is noisy — the banner header explicitly says "verify on the FDA
 *   page before acting." No email side (that's the future v2 server-side
 *   cron). Falls through silently if FDA is unreachable.
 * v0.20.1: One-tap Start button for inventory products. Mirror of the
 *   v0.14.1 Finish flow: each inventory row (desktop + mobile) gets a
 *   Start button. Clicking it opens a tiny dialog with today's date
 *   pre-filled; confirming saves the product with that startDate set,
 *   flipping it from inventory → active. Date input is bounded by
 *   purchaseDate (can't start using before you bought it) and today
 *   (can't start in the future). Saves the user from opening the full
 *   Edit dialog just to set one date. Mobile primary-blue button color
 *   to differentiate from Finish's success-green ("begin" vs "complete").
 * v0.20.0: User-facing changelog ("What's new" modal). Clicking the
 *   version chip in the header opens a modal with filter tabs (All /
 *   New feature / Improvement / Fix), a vertical timeline of past
 *   entries, and short plain-English bodies for each. New CHANGELOG
 *   const in this file holds the entries — separate from the README
 *   changelog (which is verbose / technical) so user-facing copy can
 *   stay short and action-oriented. Backfilled with ~11 entries
 *   covering v0.14.1 → v0.20.0. Status pills follow theme: NEW =
 *   primary blue, Improvement = success green, Fix = amber. Unread
 *   indicator: a small primary-blue dot on the version chip when the
 *   latest entry's version > localStorage.lastChangelogVersionSeen.
 *   Dot clears the moment the user opens the modal. Mobile-friendly
 *   layout with a stacked filter strip + tighter card padding.
 * v0.19.0: Catalog expansion. Six new seed product types (Conditioner,
 *   Razor, Skincare, Makeup, Feminine hygiene, Intimate) and 15 seed
 *   stores (Amazon, Target, Walmart, Costco, Sam's Club, Walgreens, CVS,
 *   Kroger, Jewel-Osco, Mariano's, Meijer, Trader Joe's, Whole Foods,
 *   Publix, Wegmans) pre-populated in the Add-product dropdowns.
 *   Categorization rules in guessProductTypeFromCategory extended so UPC
 *   auto-fill maps related keywords to the new types (e.g. "moisturizer"
 *   → Skincare, "tampon" → Feminine hygiene, "lipstick" → Makeup).
 *   Custom types and the user's own past store entries are still
 *   merged in, so nothing existing is lost.
 * v0.18.2: Polish pass — three small things shipped together.
 *   1. Pre-tax display defaults ON for users who haven't set a preference.
 *      Anyone who has explicitly toggled either direction keeps their
 *      choice (the localStorage value is non-null for them).
 *   2. New "Backfill brand & images" button in the Settings dialog. Walks
 *      the product list, finds anything missing brand or imageUrl, and
 *      runs each through the UPC lookup to fill in whatever the database
 *      knows. Fields the user has already set are never overwritten.
 *      Polite 300ms delay between lookups so we don't hammer the API.
 *   3. og:url, og:image, twitter:image, and a new canonical link tag now
 *      point at dev.rizzo.cc/usage across index.html / share.html /
 *      404.html. Search engines and social-media crawlers now treat
 *      dev.rizzo.cc as the source-of-truth even when the page is reached
 *      via the secondary rizzo.cc deployment.
 * v0.18.1: Tighten the mirror's privacy scrub. The v0.18.0 comment header
 *   itself mentioned the source-hostname by name in descriptive prose
 *   ("the rizzo.cc URL keeps working", etc.), which slipped through the
 *   v0.18.0 sed pass since the pass only rewrote full-hostname matches.
 *   Rephrased the header to use generic language (primary deployment /
 *   secondary deployment), AND beefed up the workflow sed to also catch
 *   bare "rizzo.cc" → "rizzo.cc" as defense-in-depth so future authors
 *   can't accidentally re-introduce the leak.
 * v0.18.0: Secondary deployment at dev.rizzo.cc/usage. The primary URL
 *   keeps working as the source-of-truth; a GitHub Action mirror at
 *   .github/workflows/mirror-to-dev.yml syncs the static files into a
 *   /usage subfolder of a second repo on every push to main. Privacy
 *   measures bake the account separation into the mirror: README.md /
 *   .github / firestore.rules excluded from the copy, sed rewrites any
 *   remaining primary-URL refs in HTML/JS to the secondary URL during
 *   the sync, and commit messages on the target repo are generic
 *   ("Update /usage") with github-actions[bot] as the author. Also
 *   scrubbed the og-image: the URL text rendered at the bottom-right
 *   of the share card is gone (was leaking the primary origin into
 *   every Discord/Slack/Twitter preview), so the same OG card works
 *   at any deployment URL. og-image.svg edited at the source,
 *   og-image.png re-rendered via sharp-cli.
 * v0.17.8: PageSpeed pass round 2 — lazy-load Chart.js. The ~200KB Chart
 *   bundle was eagerly imported at the top of app.js even though it's
 *   only used on the Dashboard tab + the per-row price-history dialog.
 *   Replaced the top-level import with `let Chart = null; let _chartLoadPromise
 *   = null;` and a new `ensureChart()` async helper that imports + registers
 *   on first call and caches the module afterward. `renderDashboard` is now
 *   async and awaits ensureChart before drawing the 6 dashboard charts;
 *   `renderPriceHistoryChart` similarly awaits before instantiating its
 *   line chart. Failed imports null out the cached promise so the next
 *   call retries fresh. Same lazy pattern already used for html2canvas
 *   (PNG export) and @zxing/browser (UPC scanner).
 * v0.17.7: PageSpeed pass round 1 (HTML hints, no JS changes). Added
 *   preconnect to gstatic (Firebase modules) and jsdelivr (Chart.js +
 *   later html2canvas/zxing) so DNS + TLS handshake starts in parallel
 *   with HTML parse. dns-prefetch for img.logo.dev (brand logos, post-
 *   auth) and identitytoolkit.googleapis.com (sign-in). color-scheme:
 *   light meta so browsers don't transiently apply dark-mode styling
 *   to form controls during initial paint. fetchpriority="high" +
 *   decoding="async" on the two LCP-candidate favicon.svg refs (header
 *   brand 36px and auth-card 56px) so the browser prioritizes them over
 *   deferred resources and decodes off the main thread. v0.17.8 will be
 *   the bigger lazy-Chart.js refactor.
 * v0.17.6: New Finished tab in the row-filter bar (alongside All / Active /
 *   Inventory). Filters to products with an end date set — useful for
 *   sorting through history (e.g. find longest-lasting toothpaste, see
 *   total spend on items you've actually used up). Persists in
 *   usage.tableFilter.v1 like the others. Empty-state message guides the
 *   user toward the Finish button on active rows.
 * v0.17.5: Hide Density + Columns controls on mobile. Both only affect the
 *   desktop table (the @media <=720px block flips .products to display:block
 *   + hides every desktop td except .mobile-card-cell, so a Compact density
 *   or a hidden Cost column has nothing to act on). The toggles were just
 *   visual noise on phones. Currency and Pre-tax stay visible — those
 *   affect numbers in the mobile cards too.
 * v0.17.4: Bundle-aware cost UI in the Add/Edit dialog. The cost field's
 *   schema treats `cost` as the FULL bundle price (allocatedCost = cost
 *   / bundleSize), but the static label "Cost (pre-tax)" never said so —
 *   easy to enter the per-item price by mistake and end up undercounting
 *   spend by a factor of bundleSize. When bundleStatus is checked, the
 *   label rebrands to "Bundle total cost (pre-tax)" and a live helper
 *   line below the input shows the per-item derivation as you type:
 *   "Per-item cost: $3.50 each." Updates on every change to bundleSize
 *   or cost. The bundle chip in the desktop table row also gets the
 *   per-item cost in its hover tooltip ("1 of 2 — $3.50 per item") for
 *   confirmation without opening the row. No data-model changes — just
 *   transparency over the existing math.
 * v0.17.3: Mobile UPC field fix. The input + Look up + Scan trio
 *   couldn't all fit on one line at narrow widths and Scan was getting
 *   pushed past the right edge, forcing horizontal scroll inside the
 *   dialog. Mobile flex-wrap rule: input takes the full first row;
 *   the two buttons share the second row equally.
 * v0.17.2: Mobile regression fix. v0.17.1's flex-wrap rule on
 *   .actions-cell had higher specificity than the mobile-block
 *   `.products tbody td { display: none }` rule, so on mobile the
 *   desktop action buttons were rendering on top of the mobile card —
 *   leading to a duplicate set of Edit/Duplicate/etc. buttons stacked
 *   above the card's own button row. Fixed by scoping both v0.17.1
 *   rules (name-wrap + actions-flex) inside @media (min-width: 721px)
 *   so they only apply on desktop. Mobile cards are unchanged.
 * v0.17.1: Two table tweaks following the v0.17.0 consolidation:
 *   - Long product names now wrap onto multiple lines instead of forcing
 *     the Name column wider. The cell caps at 280px and word-breaks on
 *     overflow so a 70-char SKU title fills 2-3 lines vertically rather
 *     than one very wide horizontal line.
 *   - Row-action buttons (Edit / Finish / Duplicate / History / Share /
 *     Delete) are now flex-wrap'd. When the cell is narrow they stack
 *     into a second row instead of forcing horizontal scroll. The row
 *     is usually already 2 lines tall thanks to the wrapping name, so
 *     stacking buttons doesn't add overall row height.
 * v0.17.0: Desktop table consolidation pass. Four changes shipped together:
 *   1. STORE + BUYER + CARD merged into a single BOUGHT BY column. Each
 *      piece keeps its own filter-chip behavior; missing pieces are
 *      skipped. Sort by BOUGHT BY orders by store first, then buyer,
 *      then card. Saves two columns of horizontal width.
 *   2. New Density toggle (Comfortable / Compact) in the display-controls
 *      bar. Compact tightens row padding and shrinks the table font for
 *      ~15% more rows per screen. Persists per browser at
 *      usage.density.v1.
 *   3. NOTES column auto-hides when nothing in the current view has any
 *      note text. Manual columns preference still applies on top.
 *   4. New Columns dropdown lets the user toggle visibility of any
 *      non-essential column (everything except NAME and ACTIONS). State
 *      persists at usage.columns.v1; "Reset" clears the override and
 *      shows everything.
 *   Bundle siblings panel colspan adjusted 19 → 17 to match the new
 *   total column count (16 desktop + 1 mobile).
 * v0.16.1: $/unit and $/day columns now show 2 decimal places instead of 4.
 *   The 4-decimal precision was forcing horizontal table scrolling on
 *   reasonable-sized monitors, and at personal-tracker scale ($1-2 per oz,
 *   a few cents per day) the extra digits were noise rather than signal.
 *   Affects table cells, dashboard cards, mobile card subtitles, chart
 *   axes/tooltips, trends-panel insight sentences, and PNG export labels —
 *   wherever moneyFine() is called. (moneyFine and money now produce
 *   identical output; left as separate functions for now to keep the
 *   diff minimal.)
 * v0.16.0: Email reorder reminders. New Settings dialog (in the user-chip
 *   toolbar) toggles a daily digest email — the usage-worker Cloudflare
 *   Worker reads /users/{uid}/meta/emailPrefs every morning, computes which
 *   actives are at >=85% of their type's average lifespan, and sends one
 *   email through Resend (max one per week so persistent reminders don't
 *   spam). Email defaults to the signed-in Google account; an override
 *   field lets the user point reminders elsewhere. The in-app reorder
 *   reminders panel is unchanged — the email is just a push version of
 *   the same algorithm.
 * v0.15.5: Mobile card actions row wraps + buttons size to content.
 *   Duplicate button text was wrapping to 2 lines (broken centering,
 *   stretched height) because min-width:64 + padding:16 couldn't fit the
 *   9-char "Duplicate" label. Dropped min-width, allow flex-wrap.
 * v0.15.4: UPC lookup auto-fill now parses size from the product TITLE
 *   when item.size is empty (which is common — UPCitemdb's dedicated size
 *   field is unreliable). New findSizeInString helper scans for
 *   "<num> <unit>" patterns and uses the last match (titles typically end
 *   with the size). Verified against real titles.
 * v0.15.3: Bug fixes + UX polish.
 *   - Fixed: Duplicate of a bundled product was inheriting the source's
 *     bundleId, causing "Position N is already taken" when the user added
 *     a separate physical bundle. Duplicate now starts a fresh bundleId.
 *   - Fixed: toast notifications appeared UNDER modal dialogs because the
 *     dialog top-layer beats CSS z-index. Toast is now a <dialog>.show()
 *     so it lives in the same top layer.
 *   - Fixed: lookupAndOfferUpc was overwriting lookupUpc's specific error
 *     messages with generic "No match" — the user couldn't see what
 *     actually failed. Preserves the specific message now.
 *   - UPC fetch: cache: 'no-store' + console diagnostics to surface what
 *     the proxy actually returned when lookups appear to fail.
 *   - Desktop type chips now color-coded per category (matches mobile).
 *   - Share + PNG combined into one Share button → dialog has both
 *     options (link + PNG export).
 *   - Size auto-decimal on blur for oz/lb/etc.
 * v0.15.2: Brand company logos via logo.dev. Same publishable token used in
 *   the stocks repo. New `brand` field captured from UPCitemdb (and editable
 *   in the dialog). Renders as a circular logo icon in the desktop name
 *   cell, mobile card head, and Edit dialog preview. Falls back to the UPC
 *   product image when no brand is set; both can fail load and self-hide.
 * v0.15.1: Bug fixes + rolling 30-day cost + mobile polish.
 *   - Fixed: purchase date defaulted to tomorrow's UTC date late at night
 *     (off-by-one for negative-offset timezones). Now uses local date.
 *   - Fixed: mobile save button silently failed when HTML5 required
 *     validation tooltips weren't visible. Form is now novalidate; JS
 *     validates explicitly and toasts the specific issue.
 *   - New: rolling 30-day cost stat tile. Sums each tracked product's
 *     proportional cost contribution to the [today-30, today] window.
 *   - New: manual "Look up" button on UPC field bypasses cache so a past
 *     failed lookup can be retried fresh.
 *   - Mobile: "Where" row split into separate Size / Store / Buyer / Card
 *     rows for better visual rhythm and tappability.
 *   - Edit dialog: shows the product image thumbnail near the UPC field
 *     when imageUrl is set.
 * v0.15.0: Favorites — new top-level view alongside Table / Dashboard /
 *   Activity. Catalog of products you remember/liked but aren't necessarily
 *   tracking. Cross-references with tracked products by UPC for "last used /
 *   times used." Doesn't affect any stats, charts, reminders, or trends.
 *   "Track new" button on each favorite pre-fills the Add dialog so you can
 *   start tracking a new instance of a remembered product in one tap.
 * v0.14.4: Full favicon coverage — SVG (modern), 32px PNG fallback,
 *   180px apple-touch-icon, 192/512 PNGs for Android, manifest.webmanifest
 *   so the app is installable as a PWA, theme-color meta tag for mobile
 *   browser chrome.
 * v0.14.3: PNG og-image alongside the SVG (Twitter/X, Facebook, LinkedIn
 *   reject SVG OG images). Added og:url + og:locale on share/404 too.
 * v0.14.2: Honest $/day math. Per-category rate now = total spend on that
 *   category / span its products covered (was sum-of-per-product-rates which
 *   double-counted sequential products of the same type — two $5 items used
 *   over 30 consecutive days now correctly shows as $0.33/day, not $0.67).
 *   Affects: $/day-by-type chart, YTD daily-cost stat, "highest daily-cost
 *   category" insight in trends panel.
 * v0.14.1: One-tap Finish button on active products. Opens a small dialog
 *   with end-date pre-filled to today; confirm marks the product finished
 *   without going through the full Edit flow.
 * v0.14.0: Search & discovery — live search input above the row-filter tabs
 *   with autocomplete dropdown (keyboard nav: ↑↓ Enter Esc); mobile type
 *   chips bumped in size and color-coded per productType for fast visual
 *   scanning.
 * v0.13.1: Activity log moved from localStorage to Firestore so it syncs
 *   across devices (was per-browser before). One-time migration of legacy
 *   localStorage entries on first run after this version. Cleared via the
 *   Activity page's Clear button now wipes the synced log everywhere.
 * v0.13.0: Open Graph + Twitter Card meta tags so links render as branded
 *   embeds in Slack, Discord, iMessage, Twitter/X, etc. New og-image.svg
 *   at standard 1200x630. share.html and 404.html got tags too.
 * v0.12.0: Multi-currency display. User picks one of 15 common currencies in
 *   the display-controls bar; all $ rendering throughout the app routes
 *   through Intl.NumberFormat with that currency code. Cost-input prefix
 *   updates to the chosen symbol too. Underlying numbers don't convert —
 *   it's a display preference, suitable for personal trackers in one
 *   currency at a time.
 * v0.11.0: Read-only share link. New standalone share.html page renders
 *   a base64-encoded product payload as a clean public card. Share button
 *   per row + mobile card opens a dialog with the link + copy-to-clipboard.
 * v0.10.1: Amazon search now uses productName when available (UPC indexing
 *   on Amazon is too sparse to be reliable). Falls back to UPC only when
 *   no name has been entered.
 * v0.10.0: Reorder reminders panel. Surfaces active products approaching or
 *   past their type's average finished lifespan. Capped at 5 most-urgent;
 *   click to open the product for editing.
 * v0.9.0: "Check current price on Amazon" link below the UPC field in the
 *   Add/Edit dialog. Opens amazon.com/s?k={upc} in a new tab. Visible only
 *   when the UPC is at least 8 digits.
 * v0.8.0: Price history per UPC. When two or more products share the same
 *   UPC (recurring purchases of the same item), a "History" button appears
 *   on each row → modal with line chart of cost over time + entry table
 *   showing each purchase and its delta vs the first.
 * v0.7.23: QoL trio — UPC field autofocus on Add, `n` keyboard shortcut to
 *   open the Add dialog, and a small spinning indicator while a UPC lookup
 *   is in flight.
 * v0.7.22: Mobile filter chips — Type, Buyer, and Card cells in mobile cards
 *   are now tappable filter chips (parity with desktop). Closes the deferred
 *   item from v0.7.10.
 * v0.7.21: Persistent UPC cache in Firestore at /users/{uid}/upcCache/{upc} —
 *   once we've ever resolved a UPC, we never hit a live API for it again.
 *   Misses are cached too so dead UPCs don't keep burning quota. OpenFoodFacts
 *   added as a fallback source when UPCitemdb misses or hits EXCEED_LIMIT.
 * v0.7.20: UPC lookup actually works now. UPCitemdb's /trial endpoint sends
 *   `Access-Control-Allow-Origin: https://www.upcitemdb.com`, so every fetch
 *   from this site was being browser-blocked silently — that's why "I haven't
 *   had success with it at all" was the user's experience. Routes through a
 *   Google Apps Script web app (server-side, no CORS) the user deployed.
 *   Proper EXCEED_LIMIT handling + more visible error pills.
 * v0.7.19: Custom 404 page (standalone 404.html). GitHub Pages auto-serves
 *   it for any unknown URL; previously visitors saw GitHub's generic black
 *   error page.
 * v0.7.18: Trend panel fix — "highest daily-cost category" insight now uses
 *   finished products only (no preliminary running rates from active items).
 * v0.7.17: Activity log — `createdAt` durable on Firestore products with
 *   one-time backfill migration; per-action log (add/edit/duplicate/delete)
 *   stored in localStorage per uid. New "Activity" tab alongside Table /
 *   Dashboard with 25/50/100/150 page-size selector and a Clear button.
 * v0.7.16: PNG export — per-product card (4:3, 1200×900), dashboard
 *   (4:3, 1600×1200), and overview (5:7 portrait, 1000×1400). Lazy-loaded
 *   html2canvas + custom off-screen templates so the output is a clean
 *   shareable card, not a screenshot of the live UI chrome.
 * v0.7.15: Product thumbnails — UPCitemdb image URL captured on lookup,
 *   stored on the product, rendered as a small square next to the product
 *   name in the desktop table and mobile cards. HTTPS-only (skips http://
 *   to avoid mixed-content blocks); onerror handler removes broken images.
 * v0.7.14: Bundle guardrails — Continue-bundle dropdown shows fill state
 *   (e.g. "2/3" or "3/3 (full)") and disables full bundles. Position
 *   uniqueness is enforced on save with a helpful "try position N" suggestion.
 * v0.7.13: Bundle model refactor — every bundled product now carries a shared
 *   `bundleId` linking siblings from the same multi-pack purchase. Clicking
 *   a bundle chip slides out a panel listing all members. One-time migration
 *   groups legacy rows. Duplicate of a bundled row inherits its bundleId.
 * v0.7.12: Trends panel above the stats bar. Five real-data insight
 *   generators (most-spent category, longest active, recently finished,
 *   top per-day burn, inventory pile-up) shuffled per page load; falls
 *   back to a "Did you know" fact tied to a product type the user owns
 *   when no generator can fire. Cached once per session.
 * v0.7.11: Three new dashboard charts — $/day by product type (burn rate),
 *   purchases by product type (frequency), and combined longest-running
 *   chart (active + past finished, top 10).
 * v0.7.10: Filter chips — Type / Buyer / Card cells in the table are now
 *   clickable; clicking adds an active filter (AND logic across columns).
 *   Active filters render as dismissible chips above the table.
 * v0.7.9: Desktop notes column collapse — long notes render as a chip,
 *   click to expand inline. State shared with mobile expandedCards Set.
 * v0.7.8: Mobile follow-ups — sort dropdown above cards (Newest / Oldest /
 *   Name / Highest $/day / Highest cost), and a "Show more / Show less"
 *   expander per card that hides Where + Notes by default to save vertical
 *   space.
 * v0.7.7: Inventory excluded from spend aggregations. Total spend, YTD spend,
 *   "Top category by spend", "Top store by spend", and the two dashboard
 *   donut/bar charts now skip products without a startDate. Counts
 *   (Active / Inventory / Finished tiles) unchanged.
 * v0.7.6: Pre-tax display toggle (above stats bar). Single chokepoint:
 *   effectiveCost() respects the toggle so every $ value flips together.
 *   "w/ Tax" column hidden via body.pretax-mode CSS class. CSV template
 *   examples switched to Y/N for bundleStatus.
 * v0.7.5: Fix bundle-continue autofilling startDate (broke inventory mode).
 *   Add Duplicate button next to Edit/Delete.
 * v0.7.4: Mobile card view — at <=720px the table flips to a stacked card
 *   layout per product. No more 1400px-min horizontal scroll on phones.
 * v0.7.3: Inventory concept (blank startDate), filter tabs (All/Active/Inventory),
 *   CSV import + CSV/JSON template downloads.
 * v0.7.0–0.7.2: YTD stats, bundle field show/hide, duplicate-with-bundle,
 *   import templates, date TZ fix, decimal formatting.
 * UPC database lookup via UPCitemdb — populates the form after scan/entry
 *   with user confirmation. Free trial endpoint, 100 req/day/IP.
 * UPC camera scanning (ZXing) lazy-loaded on first tap.
 * Phase 5: Dashboard with Chart.js.
 * Phases 3 + 4: Google Sign-In + Firestore per-user storage.
 * Data lives at /users/{uid}/products/{id} and /users/{uid}/meta/customTypes.
 * Products are synced live via onSnapshot so multi-tab/multi-device stays in sync.
 * Dashboard re-renders on every snapshot (and on view switch). */

import { auth, db, googleProvider } from './firebase-init.js';
import {
  onAuthStateChanged, signInWithPopup, signOut
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";
import {
  collection, doc, onSnapshot, setDoc, deleteDoc, getDocs, getDoc
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
// v0.17.8: Chart.js lazy-loaded on first dashboard or price-history open.
// Saves ~200KB of script parse on initial paint for users who never visit
// the Dashboard tab. The pattern matches the existing lazy imports for
// html2canvas (PNG export) and @zxing/browser (UPC scanner).
//
// Failed imports (CDN hiccup) clear _chartLoadPromise so the next call
// retries fresh instead of returning the rejected promise forever.
let Chart = null;
let _chartLoadPromise = null;
async function ensureChart() {
  if (Chart) return Chart;
  if (!_chartLoadPromise) {
    _chartLoadPromise = import('https://cdn.jsdelivr.net/npm/chart.js@4.4.0/+esm')
      .then(mod => {
        Chart = mod.Chart;
        Chart.register(...mod.registerables);
        return Chart;
      })
      .catch(err => {
        _chartLoadPromise = null; // allow retry on next call
        throw err;
      });
  }
  return _chartLoadPromise;
}

const APP_VERSION = '0.37.0';

const LEGACY_PRODUCTS_KEY = 'usage.products.v1';
const LEGACY_TYPES_KEY = 'usage.customTypes.v1';

const SEED_PRODUCT_TYPES = [
  'Underarm', 'Toothbrush', 'Toothpaste', 'Floss',
  'Mouthwash', 'Facewash', 'Shampoo', 'Soap',
  // v0.19.0: rounds out the daily-use catalog. Anyone with no custom
  // types yet sees these in the dropdown out of the gate.
  'Conditioner', 'Razor', 'Skincare', 'Makeup',
  'Feminine hygiene', 'Intimate',
];

// v0.19.0: store dropdown seeds. Currently the store select only shows
// values pulled from existing products (uniqueValues('store')) — empty for
// new users. These names appear pre-populated so common chains are one
// tap away instead of forcing a custom-add for every purchase. Merged in
// populateRecentSelect for the store field specifically.
const SEED_STORES = [
  'Amazon',
  'Target',
  'Walmart',
  'Costco',
  "Sam's Club",
  'Walgreens',
  'CVS',
  'Kroger',
  "Jewel-Osco",
  "Mariano's",
  'Meijer',
  "Trader Joe's",
  'Whole Foods',
  'Publix',
  'Wegmans',
];

const FIELDS = [
  'id', 'productType', 'productName', 'size', 'unit',
  'startDate', 'endDate', 'cost', 'costWithTax',
  'bundleStatus', 'bundleSize', 'bundlePosition', 'bundleId',
  'store', 'buyer', 'cardLast4',
  'purchaseDate', 'notes', 'upc', 'imageUrl', 'createdAt',
  // v0.28.0: Amazon ASIN (10-char product id). Optional; when set it drives a
  // direct amazon.com/dp/{ASIN} reorder link (better than a name search).
  // Shown in the dialog when the store is Amazon (or when an ASIN is already
  // present). Accepts a pasted Amazon URL and extracts the ASIN.
  'asin',
  // v0.15.2: brand name (from UPCitemdb response) — drives the company-logo
  // icon via logo.dev. Editable in the dialog so users can correct or fill
  // it in for products without UPC lookups.
  'brand',
  // v0.15.0: favorite catalog entries. When `favorite: true`, the row is a
  // standalone reference (no dates, no cost, no stats impact) — purely a
  // remembered product. Shows up in the Favorites view, never in the main
  // table or any aggregate. Cross-referenced with tracked products via UPC.
  'favorite', 'favoriteRating', 'favoriteWhy',
  // v0.36.0: expected lifespan in days for THIS product, overriding the mean
  // learned from finished products of the same type. Exists because the
  // learned mean needs 2 finished examples before it is trusted, so a type
  // with less history than that could never produce a reminder at all and the
  // silence was indistinguishable from "nothing is due". Optional; blank means
  // "use the type average".
  'reminderDays'
];

const ADD_NEW = '__add_new__';

/* ---------- module state ---------- */

let currentUser = null;
let products = [];
let customTypesCache = [];
let editingId = null;
let sortState = { column: 'startDate', dir: 'desc' };
let unsubProducts = null;
let unsubTypes = null;
let firstSnapshotSeen = false;
let currentView = 'table'; // 'table' | 'dashboard'
// Row filter for the table view: 'all' | 'active' | 'inventory' | 'finished'.
// v0.17.6: 'finished' added so the user can quickly browse history (e.g.
// find the longest-lasting toothpaste). Persisted in localStorage so each
// user's preferred view survives reloads; reset via the "Reset filters"
// button.
const FILTER_KEY = 'usage.tableFilter.v1';
let currentFilter = (() => {
  try {
    const v = localStorage.getItem(FILTER_KEY);
    return ['all', 'active', 'inventory', 'finished'].includes(v) ? v : 'all';
  } catch { return 'all'; }
})();
// Pre-tax display mode: when true, all cost calculations ignore costWithTax
// and use cost only. Affects effectiveCost (the canonical helper) and
// therefore allocatedCost / calcCostPerUnit / calcCostPerDay / totals / YTD —
// every dollar value in the UI flows through one function. The "w/ Tax"
// table column is also hidden when this is on. Persists per browser.
const PRETAX_KEY = 'usage.preTaxMode.v1';
// v0.18.2: pre-tax display defaults ON for users who haven't set a
// preference. Anyone who has explicitly toggled it (either direction) keeps
// their choice because the localStorage value is non-null.
let preTaxMode = (() => {
  try {
    const v = localStorage.getItem(PRETAX_KEY);
    if (v === null) return true; // new user: default to pre-tax
    return v === '1';
  } catch { return true; }
})();

// v0.17.0: table density mode. 'comfortable' is the original layout;
// 'compact' tightens row padding and shrinks the font for users who
// want more rows per screen. Persists per browser.
const DENSITY_KEY = 'usage.density.v1';
let densityMode = (() => {
  try {
    const v = localStorage.getItem(DENSITY_KEY);
    return v === 'compact' ? 'compact' : 'comfortable';
  } catch { return 'comfortable'; }
})();

// v0.17.0: per-column visibility for the desktop table. Each entry maps
// a column key (matches data-sort on the th and col-X on the td) to a
// boolean — true = show, false = hide. NAME and ACTIONS are intentionally
// not toggleable (the row would be useless without them) so they're
// absent from this map.
const COLUMNS_KEY = 'usage.columns.v1';
const TOGGLEABLE_COLUMNS = [
  { key: 'productType',  label: 'Type' },
  { key: 'image',        label: 'Image' }, // v0.27.7: brand logo / product image column
  { key: 'size',         label: 'Size' },
  { key: 'startDate',    label: 'Start' },
  { key: 'endDate',      label: 'End' },
  { key: 'duration',     label: 'Duration' },
  { key: 'cost',         label: 'Cost' },
  { key: 'costWithTax',  label: 'w/ Tax' },
  { key: 'costPerUnit',  label: '$/unit' },
  { key: 'costPerDay',   label: '$/day' },
  { key: 'bundleStatus', label: 'Bundle' },
  { key: 'boughtBy',     label: 'Bought by' },
  { key: 'purchaseDate', label: 'Purchased' },
  { key: 'upc',          label: 'UPC' },
  { key: 'notes',        label: 'Notes' },
];
let columnVisibility = (() => {
  // Default: everything visible. localStorage stores any user overrides.
  const defaults = Object.fromEntries(TOGGLEABLE_COLUMNS.map(c => [c.key, true]));
  try {
    const raw = localStorage.getItem(COLUMNS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, ...parsed };
  } catch { return defaults; }
})();

// v0.30.0: per-chart display prefs for the configurable time-series charts on
// the Dashboard. Each entry is { type: 'line'|'area'|'bar', months: 6|12|24|'all' }.
// Same dual-write pattern as the other viewing preferences (localStorage for
// instant/offline, Firestore uiPrefs for cross-device) — see saveUiPrefsField.
const TIMESERIES_KEY = 'usage.timeseriesCharts.v1';
const TIMESERIES_DEFAULTS = {
  costPerMonth: { type: 'line', months: 12 },
  avgPerDay:    { type: 'line', months: 12 },
  // Lifespan is naturally sparse (only months where something finished), so
  // bars read better than a line with gaps.
  avgLifespan:  { type: 'bar',  months: 12 },
};
let timeseriesPrefs = (() => {
  const defaults = JSON.parse(JSON.stringify(TIMESERIES_DEFAULTS));
  try {
    const raw = localStorage.getItem(TIMESERIES_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) || {};
    for (const k of Object.keys(defaults)) {
      if (parsed[k] && typeof parsed[k] === 'object') {
        defaults[k] = { ...defaults[k], ...parsed[k] };
      }
    }
    return defaults;
  } catch { return defaults; }
})();

// v0.22.0: demo mode (?demo=1) — bypass Firebase Auth, load sample data
// into memory, intercept save/delete to be no-ops with toast. Lets people
// see the app without signing in. Same pattern as the `sick` repo's
// demo mode. Detected once at load; rest of the app checks `isDemoMode`
// to branch behavior.
const isDemoMode = (() => {
  try { return new URLSearchParams(location.search).get('demo') === '1'; }
  catch { return false; }
})();

// Hardcoded sample products for demo mode. Realistic mix:
//   - 4 actives at varying lifecycle points (one close to reorder
//     threshold, one mid-life, two early)
//   - 2 inventory (one is a bundle sibling of an active toothpaste)
//   - 4 finished pairs that establish a meaningful per-type mean
//     lifespan (2 Underarms, 2 Toothpastes) so the reorder reminders
//     panel actually fires on the active ones
// Dates are computed relative to today so the demo always feels fresh.
const DEMO_PRODUCTS = (() => {
  const today = new Date();
  const daysAgo = (d) => {
    const t = new Date(today);
    t.setDate(t.getDate() - d);
    return t.toISOString().slice(0, 10);
  };
  const createdAt = (d) => new Date(today.getTime() - d * 86400000).toISOString();
  // v0.25.0: fully fictional product names and brands. The previous demo
  // dataset used real consumer brands (Old Spice, Crest, etc.) which
  // could have read as endorsement and accidentally mirrored the user's
  // own tracked products. Made-up brand names now — no real-world
  // collisions, clearly synthetic. Demo names use "Demo:" prefix on a
  // couple of products so it's even more obvious this is sample data.
  // Demo-fake UPCs use the 000000-prefix range that the EAN authority
  // reserves for internal use, so they never collide with a real product.
  return [
    // Active — fictional deodorant ~40d in, type mean is ~92d, ~43% through.
    { id: 'demo-1', productType: 'Underarm', productName: 'FreshGuard Sport Deodorant',
      brand: 'FreshGuard', size: 3.0, unit: 'oz',
      startDate: daysAgo(40), endDate: '', cost: 6.99, costWithTax: 7.71,
      bundleStatus: false, store: 'Amazon', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(45), upc: '000000010001', notes: '',
      createdAt: createdAt(45) },
    // Active — fictional toothpaste at ~95d into a ~107d mean (~89%, OVER reminder threshold).
    { id: 'demo-2', productType: 'Toothpaste', productName: 'BrightSmile Whitening Mint',
      brand: 'BrightSmile', size: 3.7, unit: 'oz',
      startDate: daysAgo(95), endDate: '', cost: 14.01, costWithTax: 15.41,
      bundleStatus: true, bundleSize: 4, bundlePosition: 1, bundleId: 'demo-bundle-toothpaste',
      store: 'Target', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(98), upc: '000000020002', notes: '',
      createdAt: createdAt(98) },
    // Active — shampoo, just started (very early).
    { id: 'demo-3', productType: 'Shampoo', productName: 'ScalpClear Daily Shampoo',
      brand: 'ScalpClear', size: 12.8, unit: 'fl oz',
      startDate: daysAgo(10), endDate: '', cost: 8.99, costWithTax: 9.89,
      bundleStatus: false, store: 'Walmart', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(12), upc: '', notes: '',
      createdAt: createdAt(12) },
    // Active — floss, mid-life.
    { id: 'demo-4', productType: 'Floss', productName: 'MintGlide Waxed Floss',
      brand: 'MintGlide', size: 200, unit: 'ft',
      startDate: daysAgo(20), endDate: '', cost: 3.49, costWithTax: 3.84,
      bundleStatus: false, store: 'CVS', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(25), upc: '', notes: '',
      createdAt: createdAt(25) },
    // Inventory — toothpaste 2 of 4 (bundle sibling of demo-2).
    { id: 'demo-5', productType: 'Toothpaste', productName: 'BrightSmile Whitening Mint',
      brand: 'BrightSmile', size: 3.7, unit: 'oz',
      startDate: '', endDate: '', cost: 14.01, costWithTax: 15.41,
      bundleStatus: true, bundleSize: 4, bundlePosition: 2, bundleId: 'demo-bundle-toothpaste',
      store: 'Target', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(98), upc: '000000020002', notes: '',
      createdAt: createdAt(98) },
    // Inventory — brush head waiting.
    { id: 'demo-6', productType: 'Toothbrush', productName: 'DentalGuard Pro Brush Head',
      brand: 'DentalGuard', size: 1, unit: 'count',
      startDate: '', endDate: '', cost: 9.99, costWithTax: 10.99,
      bundleStatus: false, store: 'Costco', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(15), upc: '', notes: '',
      createdAt: createdAt(15) },
    // Finished — deodorant #1 (90 days).
    { id: 'demo-7', productType: 'Underarm', productName: 'FreshGuard Sport Deodorant',
      brand: 'FreshGuard', size: 3.0, unit: 'oz',
      startDate: daysAgo(140), endDate: daysAgo(50), cost: 6.99, costWithTax: 7.71,
      bundleStatus: false, store: 'Amazon', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(145), upc: '000000010001', notes: '',
      createdAt: createdAt(145) },
    // Finished — deodorant #2 (93 days). Combined mean = ~92d.
    { id: 'demo-8', productType: 'Underarm', productName: 'FreshGuard Bold Scent Deodorant',
      brand: 'FreshGuard', size: 3.0, unit: 'oz',
      startDate: daysAgo(250), endDate: daysAgo(157), cost: 6.49, costWithTax: 7.16,
      bundleStatus: false, store: 'Walgreens', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(255), upc: '', notes: 'Liked the bolder scent',
      createdAt: createdAt(255) },
    // Finished — toothpaste #1 (110 days).
    { id: 'demo-9', productType: 'Toothpaste', productName: 'BrightSmile Pro-Health',
      brand: 'BrightSmile', size: 4.6, unit: 'oz',
      startDate: daysAgo(220), endDate: daysAgo(110), cost: 4.49, costWithTax: 4.94,
      bundleStatus: false, store: 'Target', buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(225), upc: '', notes: '',
      createdAt: createdAt(225) },
    // Finished — toothpaste #2 (105 days). Combined mean = ~107d.
    { id: 'demo-10', productType: 'Toothpaste', productName: 'GumShield Sensitive Care',
      brand: 'GumShield', size: 4.0, unit: 'oz',
      startDate: daysAgo(330), endDate: daysAgo(225), cost: 7.99, costWithTax: 8.79,
      bundleStatus: false, store: "Sam's Club", buyer: 'Demo user', cardLast4: '0000',
      purchaseDate: daysAgo(335), upc: '', notes: '',
      createdAt: createdAt(335) },
  ];
})();

// v0.20.0: user-facing changelog. Plain-English entries shown in a
// "What's new" dialog accessed by clicking the version chip in the header.
// Separate from the README changelog (which is verbose / technical, for
// future-Claude / future-me); these are short and action-oriented for
// the actual user. Newest entries first — the rendering function shows
// them in array order.
//
// Tag mapping drives the colored status pills:
//   'new'         → primary blue   (#2b5fd9)
//   'improvement' → success green  (#2d8a5f)
//   'fix'         → amber          (#d98f2b)
// An entry can have multiple tags (e.g. ['new', 'improvement']).
const CHANGELOG = [
  {
    version: '0.37.0',
    date: '2026-12-30',
    tags: ['new'],
    title: 'Finish one, start the next',
    body: 'When you mark a product finished and there is another one unopened in your inventory, the app now asks if you want to start it. It picks from the same pack first, then the same product, then anything else of the same type, oldest first. If there are different products to choose from, you can pick which one. The start date is filled in with the day you finished the last one, and you can change it. Choose Not now and nothing in your inventory changes.',
  },
  {
    version: '0.36.1',
    date: '2026-12-28',
    tags: ['fix', 'improvement'],
    title: 'Easier to see, easier to tap, and a reminder that went missing',
    body: 'Field outlines are darker, and the buttons on phone cards are bigger. If you have two of the same thing open and both are running low, you get a reminder again. An August update stopped that by mistake, and its note further down this list described the change wrongly. An unopened spare still keeps the app quiet. When you open the app from an iPhone home screen, the clock and battery now sit on a blue strip so you can read them. Home screen tips no longer show on computers, and the iPhone steps match current versions of iOS.',
  },
  {
    version: '0.36.0',
    date: '2026-12-27',
    tags: ['new', 'fix'],
    title: 'Get reminders for things the app has not learned yet',
    body: 'Reorder reminders are worked out from how long your finished products lasted, so a type needs two finished products before the app can say anything. Until then it stayed silent, which looked exactly like nothing being due. The Add and Edit form now has an Expected lifespan field. Enter 60 and the app treats that product as lasting 60 days, then reminds you at around day 51 so there is time to reorder. Leave it blank to keep using the average for the type. Duplicating a product, continuing a bundle, or looking it up by ASIN brings the number along. Reminders based on your own number are labelled that way, both here and in the email. If you still have a spare of the same type, the app stays quiet as before.',
  },
  {
    version: '0.35.0',
    date: '2026-11-25',
    tags: ['new'],
    title: 'Save a half-filled product as a draft',
    body: 'Adding a product needs a type, name, size, unit, cost and UPC before it will save, which is no help if you get interrupted or you do not know the price yet. The Add form now has a Save draft button that keeps whatever you have typed so far, with nothing required. Saved drafts appear as a Drafts button in the toolbar, which only shows up once you have one, and resuming a draft reopens the form exactly as you left it. Finish the product and save it and the draft clears itself; cancel and the draft stays put for next time. Drafts are kept apart from your real products, so a half-filled one never turns up in your table, your totals or an export.',
  },
  {
    version: '0.34.0',
    date: '2026-11-06',
    tags: ['new'],
    title: 'Help getting the app onto your home screen',
    body: 'Settings has a new "Add to home screen" section that tells you exactly what to do on the browser you are actually using - a one-tap install button on Android and Chrome, and the real Share menu steps on iPhone and iPad, where Safari never offered a button. There is also a short tip on the sign-in screen for first-time visitors, which you can dismiss and will not come back.',
  },
  {
    version: '0.33.0',
    date: '2026-11-06',
    tags: ['improvement', 'fix'],
    title: 'Looks right on an iPhone home screen, and easier to read',
    body: 'Added to your home screen, the app now fills the whole phone screen properly instead of leaving the header tucked under the clock, and the bottom row clears the home bar. Separately, some of the lighter grey text and the green "active" badge were too faint to meet the accessibility standard for readable text, so both are slightly darker now.',
  },
  {
    version: '0.32.0',
    date: '2026-08-07',
    tags: ['new'],
    title: 'Fill the form from an Amazon ASIN',
    body: 'The Amazon ASIN field has its own Look up button. If you have tracked that product before, it fills in the type, name, brand, size, unit and UPC from your last one — handy for a repeat buy. Paste a whole Amazon link and it pulls the ASIN out for you, and if you paste one into the UPC box by mistake it quietly moves it to the right field. Note it matches your own history, not Amazon: there is no free ASIN lookup, so for a brand-new product the UPC is still the way to auto-fill (and that fills the ASIN in too).',
  },
  {
    version: '0.31.1',
    date: '2026-08-06',
    tags: ['fix'],
    title: 'Row buttons line up again',
    body: 'Rows without a History button (products you\'ve only bought once, so there\'s no price history yet) had their action buttons shifted over, which made them look misaligned next to the other rows. All rows now start their buttons at the same place.',
  },
  {
    version: '0.31.0',
    date: '2026-08-06',
    tags: ['fix', 'improvement'],
    title: '$/unit now shows the unit — and stops rounding to zero',
    body: 'The $/unit column now tells you what the unit is: $1.67/oz, $0.067/ct, $0.22/load. It was also rounding too hard on high-count items — 1000 sheets of toilet paper for $0.89 was showing as $0.00, and 500 cotton swabs showed $0.01 when the real figure was $0.007. Small amounts now keep enough decimals to be true, while ordinary ones stay short and readable. Same rounding fix applies to $/day.',
  },
  {
    version: '0.30.0',
    date: '2026-08-06',
    tags: ['new'],
    title: 'Three new charts you can shape yourself',
    body: 'The Dashboard has three new month-by-month charts: what you spent each month, your average cost per day, and how long the products you finished actually lasted. Each one has its own switches — view it as a line, a filled area, or bars, over the last 6, 12, or 24 months (or your whole history). Your picks stick per chart and follow you to your other devices.',
  },
  {
    version: '0.29.0',
    date: '2026-08-06',
    tags: ['new'],
    title: 'Add a whole multipack in one go',
    body: 'Buying a 3-pack (or any multipack)? Check "Part of a bundle purchase," enter how many are in it, and a new "Create all N at once" option appears. One tap and the app adds every unit for you — auto-numbered 1 of 3, 2 of 3, 3 of 3 — instead of you entering each by hand. The first one takes the start date you set (the one you\'re opening now); the rest land in your inventory as backups, ready to start when you get to them.',
  },
  {
    version: '0.28.1',
    date: '2026-08-06',
    tags: ['fix'],
    title: 'Version "new" dot sits next to the version again',
    body: 'The little blue dot that signals an unread "What\'s new" entry was floating off to the right instead of hugging the version number. It now sits right beside it.',
  },
  {
    version: '0.28.0',
    date: '2026-08-06',
    tags: ['new'],
    title: 'Amazon ASIN + one-tap reorder link',
    body: 'Bought something on Amazon? Pick Amazon as the store and a new "Amazon ASIN" field appears. Paste the ASIN or the whole Amazon product URL (it pulls the ASIN out for you), and you get a direct "Open on Amazon" link straight to that product\'s page — much handier for reordering than a name search. If a UPC lookup already knows the ASIN, it fills in automatically. The ASIN is included in CSV/JSON exports and is searchable.',
  },
  {
    version: '0.27.8',
    date: '2026-08-06',
    tags: ['fix'],
    title: 'Reorder reminders come back when you\'re on your last one',
    body: 'A previous change silenced reorder reminders for any product type you kept a backup of in inventory — which meant types you always keep stocked went quiet for good. Now a reminder is only held back while you actually have a spare beyond the one running low. The moment you\'re down to your last unit of something and it\'s running low, the reminder (and the email) come back.',
  },
  {
    version: '0.27.7',
    date: '2026-07-20',
    tags: ['improvement'],
    title: 'Product images get their own column',
    body: 'Brand logos and product images now live in their own column in the table, just left of the name. That keeps every product name starting at the same left edge and lines the images up in a tidy vertical strip — much cleaner to scan. Don\'t want the image column? Hide it from the Columns menu like any other column.',
  },
  {
    version: '0.27.6',
    date: '2026-07-20',
    tags: ['fix'],
    title: 'Brand logo sits beside the name, not above it',
    body: 'In the table, a product with a brand logo and a long name (like the Old Spice deodorant) was showing the logo stacked on its own line above the wrapping title. The logo now stays pinned to the left of the name, and the name wraps neatly beside it.',
  },
  {
    version: '0.27.5',
    date: '2026-06-12',
    tags: ['new'],
    title: 'Privacy, terms & disclaimer page',
    body: 'A single Legal page now covers what data the app stores, what you agree to by using it, and — most usefully — what the reorder-reminder and FDA-recall numbers actually mean (and don\'t mean). Linked from the footer at the bottom of the page. The 404 page also had its version chip refreshed while I was in there.',
  },
  {
    version: '0.27.4',
    date: '2026-06-12',
    tags: ['fix'],
    title: 'Help button looks like a button now',
    body: 'The "?" Help icon in the top toolbar had a transparent background and transparent border, so it read as a stray character rather than something you could click. Now it sits in a clearly defined circle with a primary-blue border and light tint, and fills in solid blue on hover. Same behavior — click it to reopen the welcome / help guide any time.',
  },
  {
    version: '0.27.3',
    date: '2026-05-24',
    tags: ['fix'],
    title: 'No reorder nudge when you already have a backup',
    body: 'Reorder reminders now skip any product type you already have sitting in inventory. If you\'ve got an unopened backup tube of toothpaste on the shelf, the app stops telling you to reorder toothpaste — the whole point of the reminder is "buy more before you run out," and a waiting backup means you\'re covered. Both the in-app reminders panel and the daily email digest apply the same check so they stay in sync.',
  },
  {
    version: '0.27.1',
    date: '2026-05-15',
    tags: ['new'],
    title: 'Click the trend banner for details',
    body: 'The Trend panel at the top of the page is now clickable when a real insight is shown. Tap it to see exactly which products are driving the trend — e.g. "you\'ve spent the most on Underarm" opens a breakdown of every Underarm product and its share of that spend. Educational tips (the "Did you know" banner) stay non-clickable since there\'s no data to drill into.',
  },
  {
    version: '0.27.0',
    date: '2026-05-15',
    tags: ['new', 'improvement'],
    title: 'Your view follows you across devices',
    body: 'Display preferences — pre-tax toggle, currency, density, column visibility, Activity page size — now sync to your account instead of just to one browser. Set your favorite view on your laptop and the same setup shows up next time you sign in on your phone (or any other browser).',
  },
  {
    version: '0.26.0',
    date: '2026-05-15',
    tags: ['new'],
    title: 'Welcome + Help',
    body: 'A new welcome guide auto-opens once on your first sign-in to explain why the app exists, the basic Add → Start → Finish flow, and a handful of "worth knowing" tips. Always reachable any time via the new "?" Help button in the top toolbar.',
  },
  {
    version: '0.25.2',
    date: '2026-05-15',
    tags: ['improvement'],
    title: "Visible 'what's filtered' feedback",
    body: 'When you click Active, Inventory, or Finished, the stat tile now stays highlighted in blue while that filter is in effect — so you can see which group is on screen at a glance. A small "Showing only: Active" pill also appears next to the view tabs, with an × to clear back to all products.',
  },
  {
    version: '0.25.0',
    date: '2026-05-15',
    tags: ['new', 'improvement'],
    title: 'Click any stat to drill down',
    body: 'The stat tiles at the top of the page are now clickable. Tap Active / Inventory / Finished / Tracked to jump to that filter on the table. Tap Total spend, YTD, or Last 30 days to open a breakdown showing each product\'s individual contribution to that number — biggest contributors first. Click a row in the breakdown to open that product. Also moved Currency / Pre-tax / Density / Columns to above the search bar so the stats get more room at the top.',
  },
  {
    version: '0.24.0',
    date: '2026-05-15',
    tags: ['fix', 'improvement'],
    title: 'Better brand logos + backfill',
    body: 'Two fixes for older products missing logos and thumbnails. The Backfill button in Settings now retries products that had a previously-failed UPC lookup (was silently skipping them before). Brand-logo lookup also got smarter — "Head & Shoulders," "Oral-B," "St. Ives," and similar brands that don\'t follow the obvious `brandname.com` pattern now resolve correctly, plus the algorithm handles ampersands and punctuation properly. Click Settings → "Backfill brand & images" to retry your older products.',
  },
  {
    version: '0.23.0',
    date: '2026-05-12',
    tags: ['new'],
    title: 'Install as an app',
    body: 'Usage Tracker is now installable as a Progressive Web App. On Chrome / Edge / Android, look for an "Install app" button in the toolbar (next to Settings) or your browser\'s install prompt. On iPhone, use Safari\'s share menu → "Add to Home Screen." Once installed, it opens in its own window without browser chrome — and the app shell is cached so it loads instantly even on a slow connection.',
  },
  {
    version: '0.22.0',
    date: '2026-05-12',
    tags: ['new'],
    title: 'Demo mode',
    body: 'Append "?demo=1" to the URL to try the app without signing in. Ten sample products are pre-loaded covering the main categories, with mixed active / inventory / finished states so all the dashboard charts and reorder reminders have something to chew on. Changes only last for the session — nothing saves to a real account. There\'s also a "Try the demo" link on the sign-in screen.',
  },
  {
    version: '0.21.0',
    date: '2026-05-12',
    tags: ['new'],
    title: 'Possible-recall alerts',
    body: 'A new banner at the top of the page surfaces any open FDA recalls for brands in your tracked products. Severity-tinted cards (Class I red / Class II amber / Class III blue) with a Dismiss button per card and Dismiss all for the panel. Brand-only matching is imprecise so the banner is explicit about that — always verify on the FDA page before acting. Checked once per day per browser; results cache for 24 hours.',
  },
  {
    version: '0.20.1',
    date: '2026-05-11',
    tags: ['new'],
    title: 'One-tap Start button',
    body: 'Inventory products now show a Start button on each row (same place as the Finish button on active rows). Tap it, confirm today\'s date or pick a different one, and the product flips from inventory to active without opening the full Edit dialog.',
  },
  {
    version: '0.20.0',
    date: '2026-05-11',
    tags: ['new'],
    title: "What's new modal",
    body: 'Quick way to see what changed recently in the app. Click the version number any time to open this list. Filter by New feature / Improvement / Fix to scan for a specific kind of change.',
  },
  {
    version: '0.19.0',
    date: '2026-05-11',
    tags: ['new', 'improvement'],
    title: 'More product types and stores',
    body: "Six new product type seeds (Conditioner, Razor, Skincare, Makeup, Feminine hygiene, Intimate) and 15 store seeds (Target, Walmart, Costco, Sam's Club, Walgreens, CVS, Kroger, Trader Joe's, Whole Foods, and more) now pre-populated in the Add-product dropdowns. UPC auto-fill recognizes the new types too.",
  },
  {
    version: '0.18.2',
    date: '2026-05-11',
    tags: ['new', 'improvement'],
    title: 'Backfill brand & images',
    body: 'New button in Settings to look up missing brand names and product images for older products in one pass — no overwriting fields you\'ve already set. Pre-tax display now defaults to ON for new users.',
  },
  {
    version: '0.18.0',
    date: '2026-05-11',
    tags: ['new'],
    title: 'Now at dev.rizzo.cc/usage',
    body: 'The app is also accessible at dev.rizzo.cc/usage — same Firebase backend, same data, just a friendlier URL. The previous URL still works.',
  },
  {
    version: '0.17.6',
    date: '2026-05-03',
    tags: ['new'],
    title: 'Finished tab',
    body: 'New filter tab next to All / Active / Inventory that shows just products you\'ve used up — useful for sorting through history. Try clicking it then sorting by Duration to find your longest-lasting products.',
  },
  {
    version: '0.17.0',
    date: '2026-05-03',
    tags: ['new', 'improvement'],
    title: 'Slimmer table layout',
    body: 'Store / Buyer / Card merged into a single Bought by column. New Density toggle (Comfortable / Compact) and Columns dropdown let you customize the table to fit your monitor. Notes column auto-hides when nothing has notes.',
  },
  {
    version: '0.16.0',
    date: '2026-05-03',
    tags: ['new'],
    title: 'Email reorder reminders',
    body: 'A daily digest emails you when products are running low. Opt in via the new Settings button (next to Sign out). Capped at one email per week so persistent reminders don\'t spam.',
  },
  {
    version: '0.15.2',
    date: '2026-04-30',
    tags: ['new'],
    title: 'Company logos',
    body: 'Products now show a circular brand-logo icon in the table, mobile cards, and the Edit dialog. Auto-fills when you look up a UPC; editable manually too.',
  },
  {
    version: '0.15.1',
    date: '2026-04-29',
    tags: ['new', 'fix'],
    title: 'Last 30 days cost tile',
    body: 'New stat in the summary bar showing what your tracked products cost you over the past 30 days. Also fixed: purchase date no longer rolls to tomorrow late at night.',
  },
  {
    version: '0.15.0',
    date: '2026-04-29',
    tags: ['new'],
    title: 'Favorites tab',
    body: 'New top-level tab to remember products you liked but aren\'t actively tracking. Cross-references with your tracked products by UPC to show last used / times used per favorite.',
  },
  {
    version: '0.14.1',
    date: '2026-04-27',
    tags: ['new'],
    title: 'One-tap Finish button',
    body: "Marking an active product as finished used to require opening the Edit dialog and typing the end date. Now there's a single Finish button on each active row (mobile too) that opens a tiny dialog with today's date pre-filled — confirm and done.",
  },
];

// v0.26.0: welcome / onboarding modal. Auto-opens on a user's first
// sign-in; always reachable afterward via the "?" Help button. Skipped
// in demo mode — demo users are already exploring without commitment.
//
// v0.26.1: state moved from localStorage-only to Firestore-backed under
// `/users/{uid}/meta/welcomeSeen` so it follows the user across browsers
// and devices. localStorage still gets written for instant same-session
// dedup (so the modal doesn't re-open if onAuthStateChanged fires
// twice on a page load); the cloud doc is the cross-device source of
// truth. Migration: if a pre-v0.26.1 user has `localStorage.usage.
// welcomeSeen.v1=1` but no cloud doc, we treat them as seen and
// fire-and-forget a cloud write so future devices stay in sync.
const WELCOME_SEEN_KEY = 'usage.welcomeSeen.v1';

function hasSeenWelcomeLocal() {
  try { return localStorage.getItem(WELCOME_SEEN_KEY) === '1'; }
  catch { return true; }
}
function markWelcomeSeenLocal() {
  try { localStorage.setItem(WELCOME_SEEN_KEY, '1'); } catch {}
}

function welcomeSeenDoc(uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'meta', 'welcomeSeen');
}

// Async: returns true if the user has already seen the welcome modal,
// false if they haven't. Checks Firestore first (cross-device); falls
// back to localStorage with a migration write if the local flag is set
// but Firestore doesn't have the doc yet (pre-v0.26.1 users).
async function loadWelcomeSeen(uid) {
  if (!uid) return true; // no uid → can't check, treat as seen to avoid spam
  try {
    const snap = await getDoc(welcomeSeenDoc(uid));
    if (snap.exists() && snap.data()?.seenAt) return true;
  } catch (e) {
    // Firestore unreachable. Fall through to localStorage check so the
    // user isn't blocked from seeing/dismissing the welcome offline.
    console.warn('loadWelcomeSeen failed:', e);
  }
  // Cloud says no. If localStorage says yes (legacy / migration case),
  // treat as seen AND fire-and-forget a cloud write so other devices
  // pick up the state too.
  if (hasSeenWelcomeLocal()) {
    markWelcomeSeenInCloud(uid).catch(() => {});
    return true;
  }
  return false;
}

async function markWelcomeSeenInCloud(uid = currentUser?.uid) {
  if (!uid) return;
  try {
    await setDoc(
      welcomeSeenDoc(uid),
      { seenAt: new Date().toISOString(), version: APP_VERSION },
      { merge: true }
    );
  } catch (e) {
    // Non-fatal — localStorage still tracks it for this browser.
    console.warn('markWelcomeSeenInCloud failed:', e);
  }
}

function openWelcome() {
  const dlg = document.getElementById('welcome-dialog');
  if (!dlg) return;
  if (!dlg.open) dlg.showModal();
  // Mark seen everywhere:
  //  - localStorage immediately so the SAME session doesn't re-open if
  //    onAuthStateChanged refires before the cloud write completes.
  //  - Firestore async so OTHER devices/browsers respect it on next
  //    sign-in. Skipped in demo mode (no real user to write under).
  markWelcomeSeenLocal();
  if (currentUser?.uid && !isDemoMode) {
    markWelcomeSeenInCloud(currentUser.uid).catch(() => {});
  }
}
function closeWelcome() {
  const dlg = document.getElementById('welcome-dialog');
  if (dlg && dlg.open) dlg.close();
}

// v0.20.0: track the latest version the user has seen in the changelog
// modal. Drives the unread-dot indicator on the version chip — if the
// current top entry's version > lastSeen, a small primary-blue dot
// shows on the chip until the user opens the dialog.
const CHANGELOG_SEEN_KEY = 'usage.changelogLastSeen.v1';
function getLastChangelogSeen() {
  try { return localStorage.getItem(CHANGELOG_SEEN_KEY) || ''; }
  catch { return ''; }
}
// v0.27.0: split into local-only (used by loadAndApplyUiPrefs when
// applying cloud value — already writing localStorage as part of the
// cloud-→-local sync, so we shouldn't bounce back to the cloud) and
// cloud-syncing (the default for user-initiated changes — write both).
function setLastChangelogSeenLocal(version) {
  try { localStorage.setItem(CHANGELOG_SEEN_KEY, version); } catch {}
}
function setLastChangelogSeen(version) {
  setLastChangelogSeenLocal(version);
  saveUiPrefsField('changelogLastSeen', version);
}
function hasUnreadChangelog() {
  if (!CHANGELOG.length) return false;
  const latest = CHANGELOG[0].version;
  return getLastChangelogSeen() !== latest;
}

// Active filter tab in the changelog dialog. Reset to 'all' each open.
let changelogFilter = 'all'; // 'all' | 'new' | 'improvement' | 'fix'
// Mobile cards collapse Where + Notes by default to save vertical space.
// Per-product expansion state survives re-renders (in-memory only — no
// localStorage; users open detail temporarily, re-collapses on reload is fine).
const expandedCards = new Set();

// v0.7.13: only one row's bundle slide-out can be open at a time. Tracks the
// product.id whose siblings panel is currently visible. Clicking a different
// chip closes the prior one and opens the new one. Clicking the same chip
// twice collapses. Reset on sign-out via expandedCards.clear() block below.
let expandedBundleRow = null;

// v0.7.17 — Activity log. Stored in localStorage per uid (NOT in Firestore)
// because it doesn't need the same durability/sync guarantees as the product
// data, and avoiding a new subcollection means no firestore.rules change is
// required. Capped at 500 entries with a rolling window so the bucket stays
// small. createdAt timestamps for the products themselves DO live in Firestore
// (they're durable + synced); activity log entries are a derived view.
const ACTIVITY_KEY_PREFIX = 'usage.activity.v1.';
const ACTIVITY_MAX = 500;
// v0.7.17: tracks whether the currently open Add dialog was opened via the
// Duplicate button. Set by openDuplicateDialog, cleared on save or close.
// Used so handleSubmit can log the correct action — 'duplicate' instead of
// 'add' — when the user saves a duplicated row.
let pendingDuplicateSourceId = null;

let activityPageSize = (() => {
  try {
    const v = Number(localStorage.getItem('usage.activityPageSize.v1'));
    return [25, 50, 100, 150].includes(v) ? v : 25;
  } catch { return 25; }
})();

// Cell-click filters (v0.7.10). User clicks a Type / Buyer / Card cell to
// drill down to "only rows where this column equals this value." Multiple
// active filters AND together (e.g. Buyer=Me + Type=Toothpaste). Persisted
// in localStorage like the row-filter so per-user views survive reloads.
const CHIP_FILTER_KEY = 'usage.activeFilters.v1';
let activeFilters = (() => {
  try {
    const raw = localStorage.getItem(CHIP_FILTER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
})();
function persistActiveFilters() {
  try { localStorage.setItem(CHIP_FILTER_KEY, JSON.stringify(activeFilters)); } catch {}
}
let charts = {
  byType: null, byStore: null, finishedByMonth: null,
  // v0.7.11
  perDayByType: null, countByType: null, longestRunning: null,
  // v0.30.0 — configurable month-by-month time series
  costPerMonth: null, avgPerDay: null, avgLifespan: null
};
let zxingModule = null;       // lazy-loaded on first Scan tap
let scannerControls = null;   // IScannerControls returned by @zxing/browser

// Palette used for donut/category coloring — colorblind-friendly-ish and consistent across renders.
const CHART_PALETTE = [
  '#2b5fd9', '#2d8a5f', '#c23b3b', '#d98f2b', '#7a4ad9',
  '#2b9fd9', '#d92b8f', '#4a9e4a', '#b97020', '#5b6b8a',
  '#08697d', '#b03b8a'
];

// v0.15.2: company logo via logo.dev. Same publishable token used in the
// stocks repo (`pk_` prefix = client-safe by logo.dev's convention).
// v0.24.0: smarter brand → domain mapping. The MVP heuristic (lowercase +
// strip non-alphanumerics + append .com) silently failed for brands with
// ampersands, periods, or whose real website doesn't follow the obvious
// "brandname.com" pattern. Two improvements:
//   1. BRAND_ALIASES table for brands whose actual domain doesn't match
//      the synthesized one. Curated to personal-care since that's what
//      this app tracks.
//   2. Algorithm: " & " → "and" BEFORE stripping (so Head & Shoulders
//      becomes "headandshoulders.com", not "headshoulders.com"); strip
//      apostrophes (smart + straight) and periods within names; preserve
//      hyphens (Coca-Cola, Oral-B); strip anything else.
const LOGO_DEV_TOKEN = 'pk_X-1ZO13GSgeOoUrIuJ6GMQ';
const BRAND_ALIASES = {
  // Brands whose synthesized domain misses the real site. Keyed by
  // lowercased brand name (whitespace preserved, special chars kept so
  // the lookup matches what the user typed exactly).
  'head & shoulders': 'headandshoulders.com',
  'procter & gamble': 'pg.com',
  'p&g': 'pg.com',
  'st. ives': 'stives.com',
  'mr. clean': 'mrclean.com',
  'dr. pepper': 'drpepper.com',
  'dr. bronner\'s': 'drbronner.com',
  'oral-b': 'oralb.com',
  'oral b': 'oralb.com',
  'q-tips': 'qtips.com',
  'l\'oreal': 'loreal.com',
  'l\'oréal': 'loreal.com',
  'estée lauder': 'esteelauder.com',
  'estee lauder': 'esteelauder.com',
  // P&G family — some have their own domains, others redirect to pg.com.
  'always': 'always.com',
  'tampax': 'tampax.com',
};
function brandToDomain(brand) {
  const raw = String(brand || '').trim().toLowerCase();
  if (!raw) return '';
  // 1. Alias hit short-circuits everything else.
  if (BRAND_ALIASES[raw]) return BRAND_ALIASES[raw];
  // 2. Algorithm: insert "and" for ampersands, strip punctuation, keep
  //    hyphens. Order matters — ampersand needs to become "and" BEFORE
  //    we strip non-alphanumerics, otherwise it gets silently dropped.
  const s = raw
    .replace(/\s*&\s*/g, 'and')            // "Head & Shoulders" → "headandshoulders"
    .replace(/[’']/g, '')             // strip apostrophes (curly + straight)
    .replace(/\./g, '')                     // strip periods (St. Ives → stives)
    .replace(/\s+/g, '')                    // strip whitespace
    .replace(/[^a-z0-9-]/g, '');            // strip anything else; keep hyphen for Oral-B/Coca-Cola
  if (!s) return '';
  return s + '.com';
}
function brandLogoUrl(brand, size = 64) {
  const domain = brandToDomain(brand);
  if (!domain) return '';
  return `https://img.logo.dev/${encodeURIComponent(domain)}?token=${LOGO_DEV_TOKEN}&size=${size}&format=png`;
}

// v0.14.0: deterministic color per productType name. Same name always lands
// on the same palette slot, so "Toothpaste" is consistent across cards.
// Custom types fall through naturally — the hash works for any string.
function colorForType(name) {
  if (!name) return CHART_PALETTE[0];
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = ((h << 5) - h) + name.charCodeAt(i);
    h |= 0; // force int32
  }
  return CHART_PALETTE[Math.abs(h) % CHART_PALETTE.length];
}

/* ---------- calculations ---------- */

// Parse a date string as a LOCAL date (not UTC). Critical for `YYYY-MM-DD`
// inputs coming from <input type="date"> — `new Date("2026-04-20")` parses
// as UTC midnight, which in any negative-offset timezone renders as the day
// before. See v0.7.0 changelog.
function parseLocalDate(str) {
  if (!str) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str).trim());
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(str);
  return isNaN(d) ? null : d;
}

function daysBetween(startStr, endStr) {
  const start = parseLocalDate(startStr);
  if (!start) return null;
  const end = endStr ? parseLocalDate(endStr) : new Date();
  if (!end) return null;
  return Math.max(1, Math.round((end - start) / 86400000));
}

function calcDuration(p) { return daysBetween(p.startDate, p.endDate); }

// v0.36.0: read a product's manual expected lifespan. Returns a positive number
// of days, or null to mean "no override, use the learned type mean". Blank, 0,
// negative and non-numeric all return null rather than 0, because a 0-day
// lifespan would put every product permanently past due. The form stores this
// as a trimmed string and an import may supply a number, so both have to parse
// the same way. Byte-for-byte the same function as the worker's
// parseReminderDays (v0.4.0) — this panel and the email digest must never
// disagree about which products are due.
function parseReminderDays(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function effectiveCost(p) {
  // Pre-tax mode: ignore costWithTax entirely, use the pre-tax cost only.
  // Single chokepoint — every downstream calc (allocated, $/unit, $/day,
  // totals, YTD) flows through this, so flipping the toggle re-renders the
  // entire UI's monetary values consistently.
  if (preTaxMode) {
    const pre = Number(p.cost);
    return isFinite(pre) ? pre : 0;
  }
  const withTax = Number(p.costWithTax);
  if (isFinite(withTax) && withTax > 0) return withTax;
  const pre = Number(p.cost);
  return isFinite(pre) ? pre : 0;
}

function bundleDivisor(p) {
  if (!p.bundleStatus) return 1;
  const n = Number(p.bundleSize);
  return (isFinite(n) && n > 0) ? n : 1;
}

function allocatedCost(p) { return effectiveCost(p) / bundleDivisor(p); }

function calcCostPerUnit(p) {
  const size = Number(p.size);
  if (!size) return null;
  const c = allocatedCost(p);
  return isFinite(c) ? c / size : null;
}

function calcCostPerDay(p) {
  const d = calcDuration(p);
  if (!d) return null;
  const c = allocatedCost(p);
  return isFinite(c) ? c / d : null;
}

// v0.14.2: category-level $/day. Honest version of "what's my daily burn
// rate for this productType." Computed as total spend on the category
// divided by the date span those products covered.
//
// Why this is needed: summing per-product $/day rates across products of
// the same type DOUBLE-COUNTS when products were used sequentially. E.g.
// two $5 underarms used over 30 consecutive days = $0.33/day in reality,
// but sum-of-rates would say $0.67/day (each product's $5/15 rate added).
//
// Span = (latest end or today) − (earliest start). Uses today as the
// endpoint for any active products in the category. Inventory excluded.
// If there's only one product, this reduces to the same answer as
// calcCostPerDay for it.
function categoryDailyRate(type, prods = products) {
  const items = prods.filter(p => !isFavorite(p) && (p.productType || '') === type && !isInventory(p));
  if (items.length === 0) return null;
  let totalCost = 0;
  let earliest = null;
  let latest = null;
  const now = new Date();
  for (const p of items) {
    const c = allocatedCost(p);
    if (isFinite(c)) totalCost += c;
    const s = parseLocalDate(p.startDate);
    const e = p.endDate ? parseLocalDate(p.endDate) : now;
    if (!s || !e) continue;
    if (!earliest || s < earliest) earliest = s;
    if (!latest || e > latest) latest = e;
  }
  if (!earliest || !latest || totalCost <= 0) return null;
  const days = Math.max(1, Math.round((latest - earliest) / 86400000));
  return totalCost / days;
}

// Active = user has started using it and hasn't finished.
// Inventory = bought but not yet in use (no startDate).
// Finished = has an endDate.
// These three categories partition the product set.
function isActive(p) { return !p.favorite && !!p.startDate && !p.endDate; }
// v0.15.0: a favorite has no startDate but is NOT inventory — it's a catalog
// entry. Adding the !p.favorite guard at the source of truth means every
// caller of isInventory is automatically correct. isActive / isFinished
// already return false for favorites since favorites have no dates.
function isInventory(p) { return !p.favorite && !p.startDate; }
function isFinished(p) { return !p.favorite && !!p.endDate; }

// v0.15.0: favorite = catalog entry, NOT a tracked usage. Filtered out of
// every stat / chart / aggregate. Lives in its own Favorites view.
function isFavorite(p) { return p.favorite === true; }

// Convenience wrapper used by every place that aggregates real tracked
// data — stats, charts, reminders, trends, bundles, price history. Calling
// `trackedOnly()` (with no args, defaults to module `products`) is the
// idiomatic way to get the not-favorite set anywhere in the file.
function trackedOnly(arr = products) { return arr.filter(p => !isFavorite(p)); }

/* ---------- formatting ---------- */

// v0.12.0 multi-currency. User picks one currency for display; all $/€/£
// rendering goes through Intl.NumberFormat with that ISO code. Underlying
// stored numbers don't change — only the formatting symbol + locale rules.
// Persisted in localStorage. Existing data is assumed to be in whichever
// currency is active when it was entered (we don't store per-product
// currency in v0.12.0; that's a future extension if the user travels often).
const CURRENCY_KEY = 'usage.currency.v1';
const SUPPORTED_CURRENCIES = [
  { code: 'USD', label: 'US Dollar' },
  { code: 'EUR', label: 'Euro' },
  { code: 'GBP', label: 'British Pound' },
  { code: 'CAD', label: 'Canadian Dollar' },
  { code: 'AUD', label: 'Australian Dollar' },
  { code: 'JPY', label: 'Japanese Yen' },
  { code: 'INR', label: 'Indian Rupee' },
  { code: 'MXN', label: 'Mexican Peso' },
  { code: 'CHF', label: 'Swiss Franc' },
  { code: 'CNY', label: 'Chinese Yuan' },
  { code: 'BRL', label: 'Brazilian Real' },
  { code: 'KRW', label: 'South Korean Won' },
  { code: 'NZD', label: 'New Zealand Dollar' },
  { code: 'SEK', label: 'Swedish Krona' },
  { code: 'NOK', label: 'Norwegian Krone' }
];
let userCurrency = (() => {
  try {
    const v = localStorage.getItem(CURRENCY_KEY);
    if (v && SUPPORTED_CURRENCIES.some(c => c.code === v)) return v;
  } catch {}
  return 'USD';
})();

// Cached formatters — rebuilt when currency changes. Map keyed by precision
// since the dashboard uses both 2-decimal and 4-decimal variants.
let _moneyFormatters = { code: '', coarse: null, fine: null };
function getMoneyFormatters() {
  if (_moneyFormatters.code === userCurrency) return _moneyFormatters;
  // For zero-decimal currencies (JPY, KRW), Intl ignores minimumFractionDigits
  // by default — that's fine, the formatter renders ¥1234 / ₩1234.
  _moneyFormatters = {
    code: userCurrency,
    coarse: new Intl.NumberFormat(undefined, {
      style: 'currency', currency: userCurrency,
      minimumFractionDigits: 2, maximumFractionDigits: 2
    }),
    // v0.16.1: dropped from 4→2 decimals. The 4-decimal precision was
    // making the $/unit and $/day table columns wide enough to force
    // horizontal scrolling — and at personal-tracker scale ($1-2/unit,
    // a few cents per day at most) the extra precision was noise.
    // moneyFine and money now produce identical output by design.
    fine: new Intl.NumberFormat(undefined, {
      style: 'currency', currency: userCurrency,
      minimumFractionDigits: 2, maximumFractionDigits: 2
    })
  };
  return _moneyFormatters;
}

const money = n => {
  if (n == null || !isFinite(Number(n))) return '—';
  return getMoneyFormatters().coarse.format(Number(n));
};
const moneyFine = n => {
  if (n == null || !isFinite(Number(n))) return '—';
  return getMoneyFormatters().fine.format(Number(n));
};

/* v0.31.0 — adaptive-precision money for per-unit / per-day figures.
 *
 * v0.16.1 capped moneyFine at 2 decimals to stop the $/unit and $/day columns
 * forcing horizontal scroll. That's right for most values but silently breaks
 * high-count products: 1000 sheets of toilet paper at $0.89 is $0.00089/sheet,
 * which rendered as "$0.00", and 500 cotton swabs at $3.49 rendered "$0.01"
 * against a true $0.007 (a 43% error).
 *
 * Precision now scales with magnitude, so ordinary values stay short and tiny
 * ones stay truthful:
 *     >= $0.10  -> 2 decimals   $1.67   $0.75   $0.22
 *     >= $0.01  -> 3 decimals   $0.067  $0.043
 *      < $0.01  -> 4 decimals   $0.007  $0.0009
 * Width only grows for the small values that actually needed it, so the
 * no-horizontal-scroll constraint that motivated v0.16.1 still holds.
 *
 * Self-invalidating on currency change (mirrors getMoneyFormatters), so the
 * two existing cache-reset sites don't need to know about this one.
 */
let _preciseMoney = { code: '', byDec: {} };
function precisionFor(v) {
  const a = Math.abs(v);
  if (!isFinite(a) || a >= 0.1) return 2;
  if (a >= 0.01) return 3;
  return 4;
}
function moneyPrecise(n) {
  if (n == null || !isFinite(Number(n))) return '—';
  const v = Number(n);
  if (_preciseMoney.code !== userCurrency) _preciseMoney = { code: userCurrency, byDec: {} };
  const dec = precisionFor(v);
  if (!_preciseMoney.byDec[dec]) {
    _preciseMoney.byDec[dec] = new Intl.NumberFormat(undefined, {
      style: 'currency', currency: userCurrency,
      minimumFractionDigits: 2, maximumFractionDigits: dec
    });
  }
  return _preciseMoney.byDec[dec].format(v);
}

/* v0.31.0 — short forms for the units that are too long to sit in a table
 * cell as a suffix. Everything else (oz, fl oz, lb, g, kg, mL, L, gal, ft, m,
 * pack, roll, load) is already short enough and passes through unchanged. */
const UNIT_ABBREV = { count: 'ct', serving: 'srv', sheet: 'sht' };
function unitAbbrev(u) { return UNIT_ABBREV[u] || u || ''; }

// "$1.67/oz" / "$0.067/ct" — the unit makes the number interpretable at a
// glance, which a bare "$0.067" doesn't. Falls back to the bare amount when
// the product has no unit set.
function formatCostPerUnit(p) {
  const v = calcCostPerUnit(p);
  if (v == null || !isFinite(v)) return '—';
  const u = unitAbbrev(p.unit);
  return u ? `${moneyPrecise(v)}<span class="per-unit-suffix">/${escapeHtml(u)}</span>` : moneyPrecise(v);
}

function formatDate(str) {
  const d = parseLocalDate(str);
  if (!d) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDuration(p) {
  const d = calcDuration(p);
  if (d == null) return '—';
  return isActive(p)
    ? `${d}d<span class="in-use-suffix">in use</span>`
    : `${d}d`;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/* ---------- id ---------- */

function newId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

// v0.7.13 — bundleId groups all sibling rows from the same multi-pack
// purchase. Different purpose from product `id`, distinct for clarity.
function newBundleId() { return 'b-' + newId(); }

// Look up sibling rows for a given bundle. The originator row is the one
// that started the bundle (bundlePosition unset OR === 1, the canonical
// "bundle × N" chip). Sibling rows are the rest.
function bundleSiblings(bundleId) {
  if (!bundleId) return [];
  // Favorites can't be bundle members — they have no bundle data — but
  // filter defensively so a future bug couldn't poison the panel.
  return products.filter(p => !isFavorite(p) && p.bundleId === bundleId);
}

/* ---------- Firestore storage ---------- */

function productsColl(uid = currentUser?.uid) {
  return collection(db, 'users', uid, 'products');
}
function productDoc(id, uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'products', id);
}
function typesDoc(uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'meta', 'customTypes');
}

async function saveProduct(product) {
  if (isDemoMode) {
    // Demo: update in-memory products + re-render; no Firestore write.
    const idx = products.findIndex(p => p.id === product.id);
    if (idx >= 0) products[idx] = { ...products[idx], ...product };
    else products.push(product);
    render();
    toast('Demo mode — changes only last for this session.');
    return;
  }
  try { await setDoc(productDoc(product.id), product); }
  catch (e) { toast('Save failed: ' + e.message); throw e; }
}

async function deleteProduct(id) {
  if (isDemoMode) {
    products = products.filter(p => p.id !== id);
    render();
    toast('Demo mode — changes only last for this session.');
    return;
  }
  try { await deleteDoc(productDoc(id)); }
  catch (e) { toast('Delete failed: ' + e.message); throw e; }
}

async function saveCustomTypes(list) {
  if (isDemoMode) {
    customTypesCache = list.slice();
    return;
  }
  try { await setDoc(typesDoc(), { types: list }); }
  catch (e) { toast('Could not save custom types: ' + e.message); }
}

// v0.16.0: email reminder prefs. Read by usage-worker daily cron to decide
// whether to send the digest. Only the two user-controlled fields
// (reorderEmailsEnabled, notifyEmail) are written from the app — the worker
// owns lastReorderEmailSentAt / lastReorderEmailRecipientCount / lastResendId
// and we use { merge: true } to avoid clobbering them.
function emailPrefsDoc(uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'meta', 'emailPrefs');
}
async function loadEmailPrefs() {
  if (!currentUser) return null;
  try {
    const snap = await getDoc(emailPrefsDoc());
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    console.warn('loadEmailPrefs failed', e);
    return null;
  }
}
async function saveEmailPrefs({ enabled, email }) {
  if (!currentUser) throw new Error('Not signed in');
  const payload = {
    reorderEmailsEnabled: !!enabled,
    notifyEmail: (email || '').trim() || null,
  };
  await setDoc(emailPrefsDoc(), payload, { merge: true });
  return payload;
}

// v0.27.0: cross-device UI preferences. Each viewing preference that
// used to live in localStorage only (preTaxMode, density, columns,
// currency, activityPageSize, changelogLastSeen) is also mirrored to
// `/users/{uid}/meta/uiPrefs` so it follows the user across browsers
// and devices. localStorage remains the synchronous backing for
// immediate same-session feedback + offline fallback; Firestore is the
// cross-device source of truth and wins on conflict (i.e. on sign-in
// we apply cloud over local). Demo mode never writes to the cloud
// (no real user to write under). Single combined doc instead of one
// per pref so it's a single read on sign-in.
function uiPrefsDoc(uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'meta', 'uiPrefs');
}

// Fire-and-forget single-field write. Called from every preference-
// changing handler after the local state + localStorage have been
// updated. Caller doesn't await — the local change is already in
// effect, the cloud sync just propagates to other devices.
function saveUiPrefsField(field, value) {
  if (!currentUser?.uid || isDemoMode) return;
  setDoc(uiPrefsDoc(currentUser.uid), { [field]: value }, { merge: true })
    .catch(err => console.warn(`saveUiPrefsField(${field}) failed:`, err));
}

// Read cloud prefs on sign-in and apply them to local state + the UI.
// First-time users (no cloud doc) get their current localStorage
// values seeded to the cloud so subsequent devices inherit them.
// Subsequent loads on the same device usually no-op (cloud === local)
// or apply small drifts (e.g. user changed something on their phone).
async function loadAndApplyUiPrefs(uid) {
  if (!uid) return;
  let snap;
  try {
    snap = await getDoc(uiPrefsDoc(uid));
  } catch (e) {
    console.warn('loadAndApplyUiPrefs read failed:', e);
    return;
  }

  // First sign-in on cloud (or any user pre-v0.27.0): seed the doc
  // from whatever the local state is right now. Then we're done.
  if (!snap.exists()) {
    const seed = {
      preTaxMode,
      density: densityMode,
      columns: columnVisibility,
      currency: userCurrency,
      activityPageSize,
      changelogLastSeen: getLastChangelogSeen(),
      timeseriesCharts: timeseriesPrefs, // v0.30.0
    };
    setDoc(uiPrefsDoc(uid), seed, { merge: true })
      .catch(err => console.warn('uiPrefs seed write failed:', err));
    return;
  }

  const data = snap.data() || {};
  let anyApplied = false;

  // preTaxMode — boolean
  if (typeof data.preTaxMode === 'boolean' && data.preTaxMode !== preTaxMode) {
    preTaxMode = data.preTaxMode;
    try { localStorage.setItem(PRETAX_KEY, preTaxMode ? '1' : '0'); } catch {}
    const tog = document.getElementById('pretax-toggle');
    if (tog) tog.checked = preTaxMode;
    applyPreTaxMode();
    anyApplied = true;
  }

  // density — 'comfortable' | 'compact'
  if ((data.density === 'compact' || data.density === 'comfortable') && data.density !== densityMode) {
    densityMode = data.density;
    try { localStorage.setItem(DENSITY_KEY, densityMode); } catch {}
    const sel = document.getElementById('density-select');
    if (sel) sel.value = densityMode;
    applyDensityMode();
    anyApplied = true;
  }

  // columns — { key: boolean, ... } — merge with defaults so a future
  // new column added in code doesn't accidentally hide on this user.
  if (data.columns && typeof data.columns === 'object') {
    const defaults = Object.fromEntries(TOGGLEABLE_COLUMNS.map(c => [c.key, true]));
    columnVisibility = { ...defaults, ...data.columns };
    try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(columnVisibility)); } catch {}
    applyColumnVisibility();
    renderColumnsMenu();
    anyApplied = true;
  }

  // currency — 3-letter code that must be in our supported list
  if (typeof data.currency === 'string'
      && SUPPORTED_CURRENCIES.some(c => c.code === data.currency)
      && data.currency !== userCurrency) {
    userCurrency = data.currency;
    try { localStorage.setItem(CURRENCY_KEY, userCurrency); } catch {}
    const sel = document.getElementById('currency-select');
    if (sel) sel.value = userCurrency;
    _moneyFormatters = { code: '', coarse: null, fine: null }; // invalidate cache
    applyCurrencySymbol();
    anyApplied = true;
  }

  // activityPageSize — one of the fixed options
  if (typeof data.activityPageSize === 'number'
      && [25, 50, 100, 150].includes(data.activityPageSize)
      && data.activityPageSize !== activityPageSize) {
    activityPageSize = data.activityPageSize;
    try { localStorage.setItem('usage.activityPageSize.v1', String(activityPageSize)); } catch {}
    const sel = document.getElementById('activity-pagesize');
    if (sel) sel.value = String(activityPageSize);
    anyApplied = true;
  }

  // v0.30.0: timeseriesCharts — per-chart { type, months }. Merged over the
  // defaults so a chart added in a later release still gets its default when
  // an older cloud doc doesn't mention it. Validated per field so a malformed
  // doc can't put a chart into an unrenderable state.
  if (data.timeseriesCharts && typeof data.timeseriesCharts === 'object') {
    const merged = JSON.parse(JSON.stringify(TIMESERIES_DEFAULTS));
    for (const k of Object.keys(merged)) {
      const incoming = data.timeseriesCharts[k];
      if (!incoming || typeof incoming !== 'object') continue;
      if (['line', 'area', 'bar'].includes(incoming.type)) merged[k].type = incoming.type;
      if (incoming.months === 'all' || [6, 12, 24].includes(Number(incoming.months))) {
        merged[k].months = incoming.months === 'all' ? 'all' : Number(incoming.months);
      }
    }
    if (JSON.stringify(merged) !== JSON.stringify(timeseriesPrefs)) {
      timeseriesPrefs = merged;
      try { localStorage.setItem(TIMESERIES_KEY, JSON.stringify(timeseriesPrefs)); } catch {}
      syncTimeSeriesControls();
      anyApplied = true;
    }
  }

  // changelogLastSeen — version string. Trickier: we keep whichever is
  // NEWER (semver-comparable). If cloud is older than local, write local
  // back up. Prevents a stale device from re-arming the unread dot.
  if (typeof data.changelogLastSeen === 'string') {
    const local = getLastChangelogSeen();
    const cloud = data.changelogLastSeen;
    if (compareSemver(cloud, local) > 0) {
      setLastChangelogSeenLocal(cloud);
      anyApplied = true;
    } else if (compareSemver(local, cloud) > 0) {
      // Cloud is stale — push local up.
      saveUiPrefsField('changelogLastSeen', local);
    }
    applyChangelogUnreadDot();
  }

  // If any pref changed display state, do a single re-render to keep
  // everything (stats, charts, table) in sync. Skipped if nothing changed.
  if (anyApplied) render();
}

// Compare two semver strings (loose — splits on '.', numeric-compare).
// Returns -1 / 0 / +1 in the usual sort sense.
function compareSemver(a, b) {
  const pa = String(a || '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

function subscribeData(uid) {
  // v0.22.0: demo mode runs entirely off in-memory DEMO_PRODUCTS — no
  // Firestore subscription would do anything useful (the demo user has
  // no data there). Bail before opening any onSnapshot listeners.
  if (isDemoMode) return;
  unsubscribeData();

  unsubProducts = onSnapshot(productsColl(uid), snap => {
    const next = [];
    snap.forEach(d => next.push({ id: d.id, ...d.data() }));
    const wasFirstSnapshot = !firstSnapshotSeen;
    products = next;
    firstSnapshotSeen = true;
    render();
    // v0.7.13: one-time migration to assign bundleId to legacy bundled rows.
    // Runs in the background after first render — non-blocking, idempotent
    // (guarded by a per-user localStorage flag).
    migrateBundleIds(uid);
    // v0.7.17: backfill createdAt on legacy products. Same pattern.
    migrateCreatedAt(uid);
    // v0.13.1: load activity from Firestore + migrate any legacy
    // localStorage entries on first run after this version. Guarded by
    // activityLoaded so it only runs once per session.
    if (!activityLoaded) initActivityForSession(uid);
    // v0.21.0: fire the FDA recall check once on first snapshot. Cached
    // for 24h in localStorage so we don't hit the API on every page load.
    if (wasFirstSnapshot) kickoffRecallCheck();
  }, err => {
    console.error('Products subscription error:', err);
    toast('Sync error: ' + err.message);
  });

  unsubTypes = onSnapshot(typesDoc(uid), d => {
    customTypesCache = d.exists() ? (d.data().types || []) : [];
  }, err => {
    console.error('Types subscription error:', err);
  });
}

function unsubscribeData() {
  if (unsubProducts) { unsubProducts(); unsubProducts = null; }
  if (unsubTypes) { unsubTypes(); unsubTypes = null; }
  firstSnapshotSeen = false;
  destroyChart('byType');
  destroyChart('byStore');
  destroyChart('finishedByMonth');
  destroyChart('perDayByType');
  destroyChart('countByType');
  destroyChart('longestRunning');
  // v0.7.12: reset the trend-insight cache so next sign-in re-rolls fresh.
  trendInsightCache = undefined;
  // v0.7.13: reset bundle-row expansion state on sign-out so the next user
  // doesn't briefly see a stale expanded row id from the previous session.
  expandedBundleRow = null;
  expandedCards.clear();
  // v0.7.21: clear the in-memory UPC cache so different users signing in on
  // the same browser don't share L1 lookups (Firestore L2 is already
  // user-scoped via path, but this Map isn't).
  upcCache.clear();
  // v0.13.1: clear activity cache so a different user signing in doesn't
  // briefly see the prior user's entries before fetch resolves.
  activityEntries = [];
  activityLoaded = false;
}

// v0.13.1 activity log — Firestore-backed (was localStorage in v0.7.17–v0.13.0).
// Stored at /users/{uid}/activity/{logId}. The existing firestore.rules
// wildcard `match /users/{userId}/{document=**}` already covers this path.
// Per-user, syncs across devices, follows the same lifecycle as products.
//
// Legacy localStorage entries (`usage.activity.v1.<uid>`) are migrated once
// per user on the first snapshot of this version, then the localStorage key
// is left in place as a safety archive (NOT deleted) — same conservative
// pattern the legacy products migration used.

function activityKey() {
  return currentUser ? ACTIVITY_KEY_PREFIX + currentUser.uid : null;
}

function activityColl(uid = currentUser?.uid) {
  return collection(db, 'users', uid, 'activity');
}

// v0.35.0: drafts get their own subcollection, deliberately NOT `products`.
// A draft is a product with no size, unit, cost or UPC yet, and a row like
// that sitting in `products` would quietly corrupt every total, average,
// filter, chart, reorder reminder and export that reads from it. The existing
// rules already cover this path - /users/{userId}/{document=**} matches any
// depth under the user's own subtree - so no rules change was needed.
function draftsColl(uid = currentUser?.uid) {
  return collection(db, 'users', uid, 'drafts');
}
function draftDoc(id, uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'drafts', id);
}

// In-memory mirror, newest first, so the toolbar count and the picker both
// render synchronously - the same arrangement `products` and `activityEntries`
// use. Kept current by persistDraft / removeDraft rather than a listener,
// because drafts are only ever written from the tab the user is typing in.
let drafts = [];

function sortDraftsNewestFirst(list) {
  return list.slice().sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
}

async function loadDrafts(uid) {
  if (isDemoMode) { drafts = []; renderDraftsButton(); return; }
  if (!uid) return;
  try {
    const snap = await getDocs(draftsColl(uid));
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    drafts = sortDraftsNewestFirst(list);
  } catch (e) {
    // Best-effort, like the activity log: a drafts read that fails leaves the
    // toolbar button hidden rather than blocking sign-in behind an error.
    console.warn('Drafts fetch failed:', e);
    drafts = [];
  }
  renderDraftsButton();
}

// Firestore first, memory second, so a write that failed can never leave a
// draft listed in the picker that does not actually exist. Demo mode has no
// user to write under, so it stays in memory for the session - the same
// interception saveProduct makes.
async function persistDraft(draft) {
  if (!isDemoMode) {
    try { await setDoc(draftDoc(draft.id), draft); }
    catch (e) { toast('Could not save draft: ' + e.message); throw e; }
  }
  const idx = drafts.findIndex(d => d.id === draft.id);
  if (idx >= 0) drafts[idx] = draft;
  else drafts.push(draft);
  drafts = sortDraftsNewestFirst(drafts);
  renderDraftsButton();
}

async function removeDraft(id) {
  if (!isDemoMode) {
    try { await deleteDoc(draftDoc(id)); }
    catch (e) { toast('Could not delete draft: ' + e.message); throw e; }
  }
  drafts = drafts.filter(d => d.id !== id);
  renderDraftsButton();
}

// In-memory cache of activity entries so the page render stays sync. Refreshed
// after each logActivity write and on view switch / page-size change.
let activityEntries = [];
let activityLoaded = false;

async function fetchActivityFromFirestore() {
  if (!currentUser) { activityEntries = []; return; }
  try {
    const snap = await getDocs(activityColl());
    const list = [];
    snap.forEach(d => list.push({ _id: d.id, ...d.data() }));
    list.sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || ''))); // newest first
    activityEntries = list;
    activityLoaded = true;
  } catch (e) {
    console.warn('Activity fetch failed:', e);
    activityEntries = [];
  }
}

// Sync accessor used by renderActivity (which is called from various paths
// that aren't async). Returns whatever's in the cache. The cache is filled
// initially by `fetchActivityFromFirestore` after sign-in / view switch.
function loadActivity() {
  return activityEntries;
}

async function logActivity(action, p, summary = '') {
  if (!currentUser) return;
  const entry = {
    ts: new Date().toISOString(),
    action,
    productId: p?.id || '',
    productName: p?.productName || '(unnamed)',
    productType: p?.productType || '',
    summary
  };
  // Write to Firestore (auto-id). doc(collection, ...) without id picks one.
  try {
    const ref = doc(activityColl());
    await setDoc(ref, entry);
    // Update in-memory cache so the activity page reflects the write
    // immediately, without a roundtrip read.
    activityEntries.unshift({ _id: ref.id, ...entry });
    if (activityEntries.length > ACTIVITY_MAX) activityEntries.length = ACTIVITY_MAX;
  } catch (e) {
    console.warn('Activity write failed:', e);
    // Fail silently — activity log is best-effort, not critical to the save.
    return;
  }
  // If the user is currently viewing the activity page, refresh it.
  if (currentView === 'activity') renderActivity();
}

// v0.13.1 — one-time migration of localStorage activity entries to Firestore.
// Runs idempotently (per-uid flag) the first time a user signs in after this
// version. Archives the legacy localStorage key as `.migrated` rather than
// deleting outright, matching the same conservative pattern used by the
// legacy products migration. Subsequent sessions short-circuit on the flag.
const ACTIVITY_MIGRATION_KEY = 'usage.activityToFirestore.v1';

async function migrateActivityFromLocalStorage(uid) {
  const flagKey = `${ACTIVITY_MIGRATION_KEY}.${uid}`;
  try { if (localStorage.getItem(flagKey) === '1') return; } catch {}
  const localKey = ACTIVITY_KEY_PREFIX + uid;
  let legacy = null;
  try {
    const raw = localStorage.getItem(localKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) legacy = parsed;
    }
  } catch {}
  if (!legacy) {
    // Nothing to migrate; set flag so we don't re-scan every session.
    try { localStorage.setItem(flagKey, '1'); } catch {}
    return;
  }
  try {
    for (const entry of legacy) {
      const ref = doc(activityColl(uid));
      await setDoc(ref, {
        ts: entry.ts || new Date(0).toISOString(),
        action: entry.action || 'unknown',
        productId: entry.productId || '',
        productName: entry.productName || '(unnamed)',
        productType: entry.productType || '',
        summary: entry.summary || ''
      });
    }
    try {
      localStorage.setItem(flagKey, '1');
      localStorage.setItem(localKey + '.migrated', localStorage.getItem(localKey));
      localStorage.removeItem(localKey);
    } catch {}
    if (legacy.length > 0) {
      toast(`Activity log moved to your account: ${legacy.length} entr${legacy.length === 1 ? 'y' : 'ies'}.`);
    }
  } catch (e) {
    console.error('Activity migration failed:', e);
    // Don't set flag — retry next session.
  }
}

// Kicks off both migration (if needed) and initial fetch into the cache.
// Called from the products onSnapshot handler so it runs once after sign-in.
// Re-renders the activity view if it's currently visible, so the page swaps
// from "Loading…" to populated content as soon as data arrives.
async function initActivityForSession(uid) {
  await migrateActivityFromLocalStorage(uid);
  await fetchActivityFromFirestore();
  if (currentView === 'activity') renderActivity();
}

// v0.7.17 — one-time migration that backfills `createdAt` on legacy products
// that were saved before this version. Uses purchaseDate || startDate || a
// sentinel so existing rows still show *some* timestamp on the activity log
// instead of "unknown". Per-user localStorage flag prevents re-running.
const CREATEDAT_MIGRATION_KEY = 'usage.createdAtMigrated.v1';
let createdAtMigrationRunning = false;

async function migrateCreatedAt(uid) {
  if (createdAtMigrationRunning) return;
  const flagKey = `${CREATEDAT_MIGRATION_KEY}.${uid}`;
  try {
    if (localStorage.getItem(flagKey) === '1') return;
  } catch {}
  const needs = products.filter(p => !p.createdAt);
  if (needs.length === 0) {
    try { localStorage.setItem(flagKey, '1'); } catch {}
    return;
  }

  createdAtMigrationRunning = true;
  try {
    let updated = 0;
    for (const p of needs) {
      // Best-effort timestamp inference. Convert YYYY-MM-DD to local-midnight
      // ISO string. If neither date is set, use a 1970 sentinel so sorting
      // still works without polluting "recent activity" displays.
      const seedDate = p.purchaseDate || p.startDate || '1970-01-01';
      const local = parseLocalDate(seedDate);
      const iso = local ? local.toISOString() : new Date(0).toISOString();
      await setDoc(productDoc(p.id, uid), { ...p, createdAt: iso });
      updated++;
    }
    try { localStorage.setItem(flagKey, '1'); } catch {}
    if (updated > 0) console.info(`createdAt backfilled on ${updated} legacy product${updated === 1 ? '' : 's'}.`);
  } catch (err) {
    console.error('createdAt migration failed:', err);
  } finally {
    createdAtMigrationRunning = false;
  }
}

// v0.7.13 — one-time migration that groups existing bundled rows (that lack
// a bundleId from before this version) and assigns shared bundleIds plus
// sequential positions. Heuristic: rows are siblings if they share the same
// productName + purchaseDate + bundleSize. Edge case: if a user bought two
// separate 3-packs of the same item on the same day, the migration merges
// them — accepted risk for a personal usage tracker. Per-user flag in
// localStorage so we don't re-run on subsequent sessions; flag is set even
// when there's nothing to migrate so we don't re-scan every load.
const BUNDLE_MIGRATION_KEY = 'usage.bundleIdMigrated.v1';
let bundleMigrationRunning = false;

async function migrateBundleIds(uid) {
  if (bundleMigrationRunning) return;
  const flagKey = `${BUNDLE_MIGRATION_KEY}.${uid}`;
  try {
    if (localStorage.getItem(flagKey) === '1') return;
  } catch {}
  const needs = products.filter(p => p.bundleStatus && !p.bundleId);
  if (needs.length === 0) {
    try { localStorage.setItem(flagKey, '1'); } catch {}
    return;
  }

  bundleMigrationRunning = true;
  try {
    // Group by (productName, purchaseDate, bundleSize)
    const groups = new Map();
    for (const p of needs) {
      const k = `${p.productName || ''}|${p.purchaseDate || ''}|${p.bundleSize || ''}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }

    let updated = 0;
    for (const [, members] of groups) {
      const sharedBundleId = newBundleId();
      // Sort by existing bundlePosition (if set), then by id for stability.
      members.sort((a, b) => {
        const ap = Number(a.bundlePosition);
        const bp = Number(b.bundlePosition);
        const aOk = isFinite(ap) && ap > 0;
        const bOk = isFinite(bp) && bp > 0;
        if (aOk && bOk) return ap - bp;
        if (aOk) return -1;
        if (bOk) return 1;
        return String(a.id).localeCompare(String(b.id));
      });
      let nextPos = 1;
      for (const m of members) {
        const update = { ...m, bundleId: sharedBundleId };
        const pos = Number(m.bundlePosition);
        if (!isFinite(pos) || pos <= 0) {
          update.bundlePosition = nextPos;
          nextPos++;
        } else {
          nextPos = Math.max(nextPos, pos + 1);
        }
        await setDoc(productDoc(m.id, uid), update);
        updated++;
      }
    }
    try { localStorage.setItem(flagKey, '1'); } catch {}
    if (updated > 0) toast(`Bundles migrated: ${updated} row${updated === 1 ? '' : 's'} grouped.`);
  } catch (err) {
    console.error('Bundle migration failed:', err);
    // Don't set the flag on failure — retry next session.
  } finally {
    bundleMigrationRunning = false;
  }
}

/* ---------- recent-used helpers ---------- */

function uniqueValues(key) {
  const set = new Set();
  for (const p of products) {
    const v = (p[key] ?? '').toString().trim();
    if (v) set.add(v);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

function allProductTypes() {
  const combined = [...SEED_PRODUCT_TYPES];
  for (const c of customTypesCache) if (!combined.includes(c)) combined.push(c);
  return combined;
}

function bundlesList() {
  const seen = new Map();
  for (const p of products) {
    if (isFavorite(p) || !p.bundleStatus) continue;
    const key = `${p.productName}|${p.purchaseDate}|${p.bundleSize}`;
    if (!seen.has(key)) seen.set(key, p);
  }
  return [...seen.values()].sort((a, b) => (b.purchaseDate || '').localeCompare(a.purchaseDate || ''));
}

/* ---------- sort ---------- */

function getSortValue(p, column) {
  switch (column) {
    case 'size': return Number(p.size) || 0;
    case 'duration': return calcDuration(p) || 0;
    case 'cost': return Number(p.cost) || 0;
    case 'costWithTax': return effectiveCost(p);
    case 'costPerUnit': return calcCostPerUnit(p) ?? 0;
    case 'costPerDay': return calcCostPerDay(p) ?? 0;
    case 'bundleStatus': return p.bundleStatus ? 1 : 0;
    case 'endDate': return p.endDate || '\uffff';
    // v0.17.0: STORE / BUYER / CARD merged into one BOUGHT BY column. Sort
    // by store first, then buyer, then card \u2014 the leftmost piece dominates
    // ordering so click-the-header still feels like "sort by where I shop."
    case 'boughtBy': return [
      (p.store || '\uffff'),
      (p.buyer || '\uffff'),
      (p.cardLast4 || '\uffff'),
    ].join('|').toLowerCase();
    default: return (p[column] ?? '').toString().toLowerCase();
  }
}

// v0.14.0: live text search across the most-searched fields. Case-insensitive
// substring match; AND-combines with row-filter tabs and chip filters.
// Transient (not persisted) — search is meant to be momentary.
let searchQuery = '';
const SEARCH_FIELDS = ['productName', 'productType', 'brand', 'store', 'buyer', 'notes', 'upc', 'cardLast4', 'asin'];

// v0.14.0 search-autocomplete state. activeSuggestionIndex tracks keyboard
// nav through the suggestion dropdown (arrow keys); -1 means no row is
// highlighted, so Enter would just blur without opening anything.
const SUGGESTION_MAX = 8;
let activeSuggestionIndex = -1;

function setSearchQuery(q) {
  searchQuery = String(q || '').trim();
  activeSuggestionIndex = -1;
  renderTable();
  renderSearchSuggestions();
}

function suggestionMatches() {
  if (!searchQuery) return [];
  // Search the FULL tracked product list (not filteredProducts) so suggestions
  // surface matches regardless of active row-filter / chip filters. v0.15.0:
  // favorites excluded — they have their own view and search there if needed.
  return trackedOnly()
    .filter(p => productMatchesSearch(p, searchQuery))
    .slice(0, SUGGESTION_MAX);
}

function renderSearchSuggestions() {
  const list = document.getElementById('row-search-suggestions');
  const input = document.getElementById('row-search');
  if (!list || !input) return;
  // Only show when the search input has focus AND there's a query —
  // anything else closes the dropdown.
  const isFocused = document.activeElement === input;
  if (!isFocused || !searchQuery) {
    list.hidden = true;
    list.innerHTML = '';
    input.setAttribute('aria-expanded', 'false');
    return;
  }
  const matches = suggestionMatches();
  if (matches.length === 0) {
    list.hidden = false;
    list.innerHTML = `<div class="row-search-empty">No products match &ldquo;${escapeHtml(searchQuery)}&rdquo;.</div>`;
    input.setAttribute('aria-expanded', 'true');
    return;
  }
  list.innerHTML = matches.map((p, i) => {
    const status = isFinished(p) ? 'finished' : isActive(p) ? 'active' : 'inventory';
    const thumb = p.imageUrl
      ? `<img class="row-search-thumb" src="${escapeHtml(p.imageUrl)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=row-search-thumb-fallback></span>'">`
      : '<span class="row-search-thumb-fallback"></span>';
    return `<button type="button" class="row-search-suggestion${i === activeSuggestionIndex ? ' is-active' : ''}" role="option" aria-selected="${i === activeSuggestionIndex}" data-id="${p.id}">
      ${thumb}
      <span class="row-search-info">
        <span class="row-search-name">${escapeHtml(p.productName) || '(unnamed)'}</span>
        <span class="row-search-meta">
          <span class="row-search-type" style="color:${colorForType(p.productType)}">${escapeHtml(p.productType) || '—'}</span>
          <span class="badge badge-${status}">${status}</span>
        </span>
      </span>
    </button>`;
  }).join('');
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}

function moveSuggestionFocus(delta) {
  const matches = suggestionMatches();
  if (matches.length === 0) return;
  if (activeSuggestionIndex === -1) {
    activeSuggestionIndex = delta > 0 ? 0 : matches.length - 1;
  } else {
    activeSuggestionIndex = (activeSuggestionIndex + delta + matches.length) % matches.length;
  }
  renderSearchSuggestions();
  // Scroll the active suggestion into view if dropdown overflows
  const el = document.querySelector(`.row-search-suggestion.is-active`);
  if (el) el.scrollIntoView({ block: 'nearest' });
}

function pickActiveSuggestion() {
  const matches = suggestionMatches();
  if (activeSuggestionIndex < 0 || activeSuggestionIndex >= matches.length) return;
  const p = matches[activeSuggestionIndex];
  if (p) openSuggestion(p.id);
}

function openSuggestion(id) {
  const input = document.getElementById('row-search');
  if (input) input.blur();
  const list = document.getElementById('row-search-suggestions');
  if (list) list.hidden = true;
  openEditDialog(id);
}

function productMatchesSearch(p, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  for (const f of SEARCH_FIELDS) {
    const v = p[f];
    if (v && String(v).toLowerCase().includes(needle)) return true;
  }
  return false;
}

function filteredProducts() {
  // v0.15.0: favorites never appear in the main table — they live in the
  // dedicated Favorites view. Stats/charts/aggregates also exclude them.
  let list = trackedOnly();
  // Row-filter tabs (All / Active / Inventory / Finished) — applied first.
  if (currentFilter === 'active') list = list.filter(isActive);
  else if (currentFilter === 'inventory') list = list.filter(isInventory);
  else if (currentFilter === 'finished') list = list.filter(isFinished);
  // Cell-click chip filters (v0.7.10). AND across columns: a row must match
  // every active filter to survive. Empty-string filter values (defensive)
  // are treated as "no filter" for that column.
  for (const [col, val] of Object.entries(activeFilters)) {
    if (val === '' || val == null) continue;
    list = list.filter(p => String(p[col] ?? '') === String(val));
  }
  // v0.14.0: text search (last so it filters the already-narrowed list).
  if (searchQuery) list = list.filter(p => productMatchesSearch(p, searchQuery));
  return list;
}

// v0.7.10 helpers — manipulate activeFilters and re-render. Each filter is
// keyed by the column name (productType / buyer / cardLast4) with a single
// string value. Setting the same column twice just replaces the value.
function addFilter(col, val) {
  if (!col) return;
  activeFilters[col] = String(val ?? '');
  persistActiveFilters();
  renderTable();
}
function removeFilter(col) {
  delete activeFilters[col];
  persistActiveFilters();
  renderTable();
}
function clearChipFilters() {
  activeFilters = {};
  persistActiveFilters();
  renderTable();
}

// Human-friendly label for a filter column. Used in the active-filter bar.
function filterColLabel(col) {
  return ({ productType: 'Type', buyer: 'Buyer', cardLast4: 'Card' })[col] || col;
}

function sortedProducts() {
  const { column, dir } = sortState;
  const list = filteredProducts().slice();
  list.sort((a, b) => {
    const va = getSortValue(a, column);
    const vb = getSortValue(b, column);
    if (typeof va === 'number' && typeof vb === 'number') {
      return dir === 'asc' ? va - vb : vb - va;
    }
    return dir === 'asc'
      ? String(va).localeCompare(String(vb))
      : String(vb).localeCompare(String(va));
  });
  return list;
}

function defaultDirForColumn(col) {
  const descFirst = ['startDate', 'endDate', 'purchaseDate', 'cost', 'costWithTax',
    'costPerUnit', 'costPerDay', 'size', 'duration'];
  return descFirst.includes(col) ? 'desc' : 'asc';
}

function handleHeaderClick(th) {
  const col = th.dataset.sort;
  if (!col) return;
  if (sortState.column === col) {
    sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
  } else {
    sortState = { column: col, dir: defaultDirForColumn(col) };
  }
  render();
}

// Mobile sort dropdown — desktop has clickable column headers, but on mobile
// the table is a stack of cards with no headers visible. The dropdown encodes
// "column.dir" pairs (e.g. "productName.asc") that map directly into sortState.
function handleMobileSortChange(value) {
  const [column, dir] = String(value).split('.');
  if (!column || !dir) return;
  sortState = { column, dir };
  render();
}

/* ---------- rendering ---------- */

// v0.7.10 — show a strip of dismissible chips for any active cell-click
// filters. Hidden when no filters are active. Each chip shows
// "Type: Toothpaste ×" and clicking the × removes that filter. There's
// also a "Clear all" link when 2+ filters are active.
function renderActiveFilterBar() {
  const bar = document.getElementById('active-filter-bar');
  if (!bar) return;
  const entries = Object.entries(activeFilters).filter(([, v]) => v !== '' && v != null);
  if (entries.length === 0) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }
  bar.hidden = false;
  const chips = entries.map(([col, val]) =>
    `<button type="button" class="filter-chip" data-clear-col="${escapeHtml(col)}" title="Click to remove this filter">
      <span class="filter-chip-key">${escapeHtml(filterColLabel(col))}:</span>
      <span class="filter-chip-val">${escapeHtml(val)}</span>
      <span class="filter-chip-x" aria-hidden="true">&times;</span>
    </button>`
  ).join('');
  const clearAll = entries.length > 1
    ? `<button type="button" id="filter-chip-clear-all" class="btn btn-ghost">Clear all</button>`
    : '';
  bar.innerHTML = chips + clearAll;
}

function render() {
  renderTrendsPanel();
  // v0.21.0: recall alerts sit above reminders — safety beats convenience.
  // Cheap render from localStorage cache; no API call here.
  renderRecallsPanel();
  renderReorderReminders();
  renderTable();
  renderStats();
  renderDashboard();
  // v0.15.0: refresh favorites view if it's currently active. Otherwise it
  // re-renders on view switch via setView.
  if (currentView === 'favorites') renderFavorites();
}

function renderTable() {
  renderActiveFilterBar();
  const body = document.getElementById('products-body');
  const empty = document.getElementById('empty-state');
  const loading = document.getElementById('loading-state');
  body.innerHTML = '';

  if (!firstSnapshotSeen && currentUser) {
    loading.hidden = false;
    empty.hidden = true;
    return;
  }
  loading.hidden = true;

  const visible = sortedProducts();
  const hasChipFilters = Object.values(activeFilters).some(v => v !== '' && v != null);
  if (visible.length === 0) {
    empty.hidden = false;
    if (products.length === 0) {
      empty.innerHTML = 'No products tracked yet. Click <strong>+ Add product</strong> to get started.';
    } else if (searchQuery) {
      // v0.14.0: search is the most-likely current source of zero results
      // when the user just typed something. Surface it first.
      empty.innerHTML = `No products match <strong>&ldquo;${escapeHtml(searchQuery)}&rdquo;</strong>. Try a different term, or <strong>Reset</strong> to clear all filters.`;
    } else if (hasChipFilters) {
      empty.innerHTML = 'No products match the active filters. Click the <strong>×</strong> on any chip above to remove it.';
    } else if (currentFilter === 'active') {
      empty.innerHTML = 'No <strong>active</strong> products right now. Switch to <strong>All</strong> or <strong>Inventory</strong> to see your other items.';
    } else if (currentFilter === 'inventory') {
      empty.innerHTML = 'No products in <strong>inventory</strong>. Add a product and leave the <em>Start date</em> blank to record items you\'ve bought but not started using.';
    } else if (currentFilter === 'finished') {
      empty.innerHTML = 'No <strong>finished</strong> products yet. As you use up active items and tap <strong>Finish</strong>, they\'ll show up here.';
    }
  } else {
    empty.hidden = true;
    for (const p of visible) {
      body.appendChild(renderRow(p));
      // v0.7.13: when this row's bundle chip has been tapped, inject a
      // full-width sibling-list row immediately below it.
      if (expandedBundleRow === p.id && p.bundleId) {
        body.appendChild(renderBundleSiblingsRow(p));
      }
    }
  }

  // v0.17.0: auto-hide the Notes column when nothing in the current view
  // actually has notes — saves a column of width on tables of products
  // that aren't annotated. Independent of the user's manual columns
  // preference (which still applies on top via body.cols-hide-notes).
  const tableEl = document.getElementById('products-table');
  if (tableEl) {
    const anyNotes = visible.some(p => p.notes && p.notes.trim().length);
    tableEl.classList.toggle('no-notes-data', !anyNotes);
  }

  document.querySelectorAll('#products-table thead th[data-sort]').forEach(th => {
    th.classList.remove('sort-asc', 'sort-desc');
    if (th.dataset.sort === sortState.column) {
      th.classList.add(sortState.dir === 'asc' ? 'sort-asc' : 'sort-desc');
    }
  });
}

// Mobile card layout — what each product looks like at viewport <= 720px.
// Reuses the .name-link / .edit-btn / .delete-btn classes so the existing
// table-wrap event delegation in attachTableHandlers picks up clicks here too.
function renderMobileCard(p) {
  // v0.36.1: History moves to the bottom row when Start or Finish is showing,
  // so both rows stay full (see .mc-actions). Ordered here rather than with CSS
  // `order`, so keyboard and screen-reader order match what is on screen.
  const hasStep = isInventory(p) || isActive(p);
  const historyBtn = priceHistoryCount(p.upc) >= 2
    ? `<button type="button" class="history-btn" data-id="${p.id}" title="Price history for this UPC">History</button>`
    : '';
  const startLabel = p.startDate ? formatDate(p.startDate) : 'inventory';
  let endLabel;
  if (p.endDate) endLabel = `<span class="badge badge-finished">${formatDate(p.endDate)}</span>`;
  else if (isInventory(p)) endLabel = '<span class="badge badge-inventory">inventory</span>';
  else endLabel = '<span class="badge badge-active">active</span>';

  const dur = calcDuration(p);
  let durationStr = '';
  if (dur != null) {
    if (isActive(p)) durationStr = ` &middot; ${dur}d running`;
    else if (isFinished(p)) durationStr = ` &middot; ${dur}d total`;
  }

  // Route through effectiveCost so the mobile card respects the pre-tax toggle.
  const eff = effectiveCost(p);
  const costPrimary = eff > 0 ? money(eff) : '—';
  const costPerDay = calcCostPerDay(p);
  const perDayStr = costPerDay != null ? ` &middot; ${moneyPrecise(costPerDay)}/day` : '';

  // v0.15.1: each meta value gets its own labeled row instead of being
  // crammed onto a single line. Better use of card vertical space and
  // makes each value individually scannable. Buyer and Card render as
  // .cell-chip filter buttons (matching desktop); Size and Store render
  // as plain values.
  const sizeRow = (p.size && p.unit)
    ? `<div class="mc-row mc-row-extra"><dt>Size</dt><dd>${escapeHtml(p.size)} ${escapeHtml(p.unit)}</dd></div>`
    : '';
  const storeRow = p.store
    ? `<div class="mc-row mc-row-extra"><dt>Store</dt><dd>${escapeHtml(p.store)}</dd></div>`
    : '';
  const buyerRow = p.buyer
    ? `<div class="mc-row mc-row-extra"><dt>Buyer</dt><dd><button type="button" class="cell-chip mc-meta-chip" data-filter-col="buyer" data-filter-val="${escapeHtml(p.buyer)}" title="Filter to ${escapeHtml(p.buyer)}">${escapeHtml(p.buyer)}</button></dd></div>`
    : '';
  const cardRow = p.cardLast4
    ? `<div class="mc-row mc-row-extra"><dt>Card</dt><dd><button type="button" class="cell-chip mc-meta-chip" data-filter-col="cardLast4" data-filter-val="${escapeHtml(p.cardLast4)}" title="Filter to card &bull;&bull;&bull;&bull; ${escapeHtml(p.cardLast4)}">&bull;&bull; ${escapeHtml(p.cardLast4)}</button></dd></div>`
    : '';
  const metaRows = sizeRow + storeRow + buyerRow + cardRow;

  // v0.7.13: clickable bundle chip on mobile too, opens the same sibling
  // slide-out (rendered inline inside the card when expanded).
  const bundleChip = (() => {
    if (!p.bundleStatus) return '';
    const label = p.bundlePosition
      ? `${escapeHtml(p.bundlePosition)} of ${escapeHtml(p.bundleSize || '?')}`
      : `bundle &times; ${escapeHtml(p.bundleSize || '?')}`;
    const cls = p.bundlePosition ? 'badge-bundle-member' : 'badge-bundle-origin';
    if (p.bundleId) {
      return `<button type="button" class="badge bundle-chip ${cls}" data-bundle-id="${escapeHtml(p.bundleId)}" data-row-id="${p.id}" title="Tap to see all bundle members">${label}</button>`;
    }
    return `<span class="badge ${cls}">${label}</span>`;
  })();

  // Show-more expander: Where + Notes are tagged with .mc-row-extra so the
  // CSS can hide them by default. The button only renders if there's anything
  // to hide — no point showing "Show more" on a card with no extra rows.
  const expanded = expandedCards.has(p.id);
  const hasExtras = !!(metaRows || p.notes);

  // v0.24.1: thumb moved out of mc-head and into the title row so it sits
  // inline with the product name at a size matching the line height,
  // instead of stacking above the wrapping name as its own block.
  const thumbHtml = (() => {
    // v0.25.0: explicit width/height attrs for the mobile thumb too.
    if (p.brand) return `<img class="mc-thumb mc-thumb-logo" src="${escapeHtml(brandLogoUrl(p.brand))}" alt="${escapeHtml(p.brand)} logo" loading="lazy" width="22" height="22" onerror="this.remove()">`;
    if (p.imageUrl) return `<img class="mc-thumb" src="${escapeHtml(p.imageUrl)}" alt="" loading="lazy" width="22" height="22" onerror="this.remove()">`;
    return '';
  })();
  return `
    <div class="mc${expanded ? ' mc-expanded' : ''}">
      <div class="mc-head">
        ${p.productType ? `<button type="button" class="cell-chip mc-type-chip" style="background:${colorForType(p.productType)};color:#fff;border-color:transparent" data-filter-col="productType" data-filter-val="${escapeHtml(p.productType)}" title="Tap to filter to ${escapeHtml(p.productType)}">${escapeHtml(p.productType)}</button>` : '<span class="mc-type">—</span>'}
        <span class="mc-status">${endLabel}</span>
      </div>
      <div class="mc-title-row">
        ${thumbHtml}
        <button type="button" class="mc-name name-link" data-id="${p.id}" title="Edit product">${escapeHtml(p.productName)}</button>
      </div>
      <dl class="mc-grid">
        <div class="mc-row"><dt>Started</dt><dd>${startLabel}${durationStr}</dd></div>
        <div class="mc-row"><dt>Cost</dt><dd>${costPrimary}${perDayStr}</dd></div>
        ${bundleChip ? `<div class="mc-row"><dt>Bundle</dt><dd>${bundleChip}</dd></div>` : ''}
        ${metaRows}
        ${p.notes ? `<div class="mc-row mc-row-extra mc-row-notes"><dt>Notes</dt><dd>${escapeHtml(p.notes)}</dd></div>` : ''}
      </dl>
      ${hasExtras ? `<button type="button" class="mc-more-btn" data-id="${p.id}">${expanded ? 'Show less' : 'Show more'}</button>` : ''}
      ${(p.bundleId && expandedBundleRow === p.id) ? renderBundleSiblingsInline(p) : ''}
      <div class="mc-actions">
        <button type="button" class="edit-btn" data-id="${p.id}">Edit</button>
        ${isInventory(p) ? `<button type="button" class="start-btn start-btn-primary" data-id="${p.id}" title="Start using this product">Start</button>` : ''}
        ${isActive(p) ? `<button type="button" class="finish-btn finish-btn-primary" data-id="${p.id}" title="Mark as finished">Finish</button>` : ''}
        <button type="button" class="duplicate-btn" data-id="${p.id}">Duplicate</button>
        ${hasStep ? '' : historyBtn}
        <button type="button" class="delete-btn" data-id="${p.id}">Delete</button>
        ${hasStep ? historyBtn : ''}
        <button type="button" class="share-btn" data-id="${p.id}" title="Share link or export PNG">Share</button>
      </div>
    </div>
  `;
}

function renderRow(p) {
  const tr = document.createElement('tr');
  // Each row carries BOTH the desktop cells (one td per column) and a single
  // .mobile-card-cell at the end. CSS toggles which set is visible based on
  // viewport — desktop hides .mobile-card-cell, mobile hides everything else
  // on the row and lets the card render as a block. Same DOM, two layouts,
  // no duplicated event-handler wiring.
  tr.innerHTML = `
    <td class="col-productType">${p.productType ? `<button type="button" class="cell-chip cell-chip-type" style="background:${colorForType(p.productType)};color:#fff;border-color:transparent" data-filter-col="productType" data-filter-val="${escapeHtml(p.productType)}" title="Filter to ${escapeHtml(p.productType)}">${escapeHtml(p.productType)}</button>` : '—'}</td>
    <td class="col-image">${(() => {
      // v0.15.2: prefer brand company logo (consistent visual scanning by
      // brand). If no brand, fall back to UPC product image. Both onerror
      // handlers self-remove on load failure.
      // v0.25.0: explicit width/height attrs so the browser sizes the
      // thumb correctly even before CSS loads (or if the SW serves a
      // stale style.css from cache). Belt-and-suspenders against the
      // "thumb renders at natural 64px" stale-cache failure mode.
      // v0.27.7: logo/image lives in its own column (was inline in the name
      // cell) so thumbnails align in a vertical strip and every name starts
      // at the same left edge.
      if (p.brand) return `<img class="name-thumb name-thumb-logo" src="${escapeHtml(brandLogoUrl(p.brand))}" alt="${escapeHtml(p.brand)} logo" loading="lazy" width="24" height="24" onerror="this.remove()">`;
      if (p.imageUrl) return `<img class="name-thumb" src="${escapeHtml(p.imageUrl)}" alt="" loading="lazy" width="24" height="24" onerror="this.remove()">`;
      return '';
    })()}</td>
    <td class="name-cell col-productName"><button type="button" class="name-link" data-id="${p.id}" title="Edit product">${escapeHtml(p.productName)}</button></td>
    <td class="num col-size">${escapeHtml(p.size)} ${escapeHtml(p.unit)}</td>
    <td class="col-startDate">${formatDate(p.startDate)}</td>
    <td class="col-endDate">${p.endDate ? formatDate(p.endDate) : (isInventory(p) ? '<span class="badge badge-inventory">inventory</span>' : '<span class="badge badge-active">active</span>')}</td>
    <td class="num col-duration">${formatDuration(p)}</td>
    <td class="num col-cost">${money(p.cost)}</td>
    <td class="num cell-with-tax col-costWithTax">${p.costWithTax ? money(p.costWithTax) : '—'}</td>
    <td class="num col-costPerUnit">${formatCostPerUnit(p)}</td>
    <td class="num col-costPerDay">${moneyPrecise(calcCostPerDay(p))}</td>
    <td class="col-bundleStatus">${(() => {
      if (!p.bundleStatus) return '—';
      const label = p.bundlePosition
        ? `${escapeHtml(p.bundlePosition)} of ${escapeHtml(p.bundleSize || '?')}`
        : `bundle &times; ${escapeHtml(p.bundleSize || '?')}`;
      const cls = p.bundlePosition ? 'badge-bundle-member' : 'badge-bundle-origin';
      // v0.17.4: show per-item cost in the tooltip so users hovering over a
      // bundle chip can confirm the math without opening the row. Computed
      // from allocatedCost which already handles bundle division correctly.
      const perItem = allocatedCost(p);
      const costPart = isFinite(perItem) && perItem > 0 ? ` — ${money(perItem)} per item` : '';
      // v0.7.13: clickable when bundleId is set — opens the slide-out sibling
      // panel below the row. Pre-migration legacy rows (no bundleId yet) fall
      // back to the static span until the migration runs.
      if (p.bundleId) {
        return `<button type="button" class="badge bundle-chip ${cls}" data-bundle-id="${escapeHtml(p.bundleId)}" data-row-id="${p.id}" title="Click to see all bundle members${costPart}">${label}</button>`;
      }
      return `<span class="badge ${cls}" title="Bundle of ${escapeHtml(p.bundleSize || '?')}${costPart}">${label}</span>`;
    })()}</td>
    <td class="col-boughtBy">${(() => {
      // v0.17.0: STORE + BUYER + CARD consolidated into one column to free
      // horizontal space. Each piece keeps its own filter-chip behavior so
      // clicking still narrows the table; missing pieces are skipped, and
      // an entirely empty cell renders as a single em-dash.
      const parts = [];
      if (p.store) parts.push(`<span class="bb-store">${escapeHtml(p.store)}</span>`);
      if (p.buyer) parts.push(`<button type="button" class="cell-chip bb-chip" data-filter-col="buyer" data-filter-val="${escapeHtml(p.buyer)}" title="Filter to ${escapeHtml(p.buyer)}">${escapeHtml(p.buyer)}</button>`);
      if (p.cardLast4) parts.push(`<button type="button" class="cell-chip bb-chip" data-filter-col="cardLast4" data-filter-val="${escapeHtml(p.cardLast4)}" title="Filter to card •••• ${escapeHtml(p.cardLast4)}">•••• ${escapeHtml(p.cardLast4)}</button>`);
      if (!parts.length) return '—';
      return `<div class="bought-by">${parts.join('<span class="bb-sep" aria-hidden="true">·</span>')}</div>`;
    })()}</td>
    <td class="col-purchaseDate">${formatDate(p.purchaseDate)}</td>
    <td class="col-upc"><code>${escapeHtml(p.upc)}</code></td>
    <td class="notes-cell col-notes">${(() => {
      // Notes column is space-hungry on a wide desktop table. Show a short
      // preview chip; click to expand inline. Reuses the .mc-more-btn click
      // handler? No — desktop has its own toggle (notes-chip class).
      // Expansion state shares the expandedCards Set so opening on mobile
      // and switching to desktop keeps it open.
      if (!p.notes) return '';
      const PREVIEW = 40;
      const expanded = expandedCards.has(p.id);
      const text = escapeHtml(p.notes);
      const truncated = p.notes.length > PREVIEW;
      if (!truncated) return `<span class="notes-text">${text}</span>`;
      const preview = escapeHtml(p.notes.slice(0, PREVIEW)) + '…';
      return expanded
        ? `<button type="button" class="notes-chip is-expanded" data-id="${p.id}" title="Click to collapse"><span class="notes-text">${text}</span></button>`
        : `<button type="button" class="notes-chip" data-id="${p.id}" title="Click to expand">${preview}</button>`;
    })()}</td>
    <td class="actions-cell col-actions">
      <button type="button" class="edit-btn" data-id="${p.id}">Edit</button>
      ${isInventory(p) ? `<button type="button" class="start-btn" data-id="${p.id}" title="Start using this product — sets start date">Start</button>` : ''}
      ${isActive(p) ? `<button type="button" class="finish-btn" data-id="${p.id}" title="Mark as finished — sets end date">Finish</button>` : ''}
      <button type="button" class="duplicate-btn" data-id="${p.id}" title="Duplicate this product as a new entry">Duplicate</button>
      ${priceHistoryCount(p.upc) >= 2 ? `<button type="button" class="history-btn" data-id="${p.id}" title="Price history for this UPC across all purchases">History</button>` : ''}
      <button type="button" class="share-btn" data-id="${p.id}" title="Share link or export PNG">Share</button>
      <button type="button" class="delete-btn" data-id="${p.id}">Delete</button>
    </td>
    <td class="mobile-card-cell">${renderMobileCard(p)}</td>
  `;
  return tr;
}

// v0.7.13 — full-width row inserted below an expanded bundle row, listing
// all sibling rows that share the same bundleId. Clicking a sibling jumps
// to its Edit dialog. The current row is highlighted via .is-current.
// Renders as a `<tr>` with a single colspan'd `<td>` so it spans the full
// table width. v0.27.7: 17 desktop columns + 1 mobile-card-cell = 18 total
// (v0.17.0 had 16 desktop after STORE/BUYER/CARD merged; v0.27.7 added the
// Image column, +1).
// Shared body of the slide-out panel — inner HTML only, used both for the
// desktop full-width row and the mobile inline-in-card variant.
function renderBundleSiblingsInner(p) {
  const siblings = bundleSiblings(p.bundleId);
  siblings.sort((a, b) => {
    const ap = Number(a.bundlePosition);
    const bp = Number(b.bundlePosition);
    const aOk = isFinite(ap) && ap > 0;
    const bOk = isFinite(bp) && bp > 0;
    if (aOk && bOk) return ap - bp;
    if (aOk) return -1;
    if (bOk) return 1;
    return 0;
  });
  const totalSlots = Number(p.bundleSize) || siblings.length;
  const filled = siblings.length;
  const remaining = Math.max(0, totalSlots - filled);
  const items = siblings.map(s => {
    const isCurrent = s.id === p.id;
    const status = isFinished(s) ? 'finished' : isActive(s) ? 'active' : 'inventory';
    const posLabel = s.bundlePosition ? `#${escapeHtml(s.bundlePosition)}` : '#?';
    return `<button type="button" class="bundle-sibling${isCurrent ? ' is-current' : ''}" data-id="${s.id}" title="Click to edit ${escapeHtml(s.productName)}">
      <span class="bundle-sibling-pos">${posLabel}</span>
      <span class="bundle-sibling-name">${escapeHtml(s.productName) || '(unnamed)'}</span>
      <span class="badge badge-${status}">${status}</span>
    </button>`;
  }).join('');
  const remainingNote = remaining > 0
    ? `<span class="bundle-siblings-remaining">${remaining} slot${remaining === 1 ? '' : 's'} unfilled — use <em>Continue existing bundle</em> in the Add dialog to fill the rest.</span>`
    : '';
  return `<div class="bundle-siblings">
    <div class="bundle-siblings-header">
      <span class="bundle-siblings-label">Bundle members <strong>${filled} of ${escapeHtml(String(totalSlots))}</strong></span>
      <button type="button" class="bundle-siblings-close" data-bundle-close="1" title="Close">&times;</button>
    </div>
    <div class="bundle-siblings-list">${items}</div>
    ${remainingNote}
  </div>`;
}

function renderBundleSiblingsInline(p) {
  return renderBundleSiblingsInner(p);
}

function renderBundleSiblingsRow(p) {
  const tr = document.createElement('tr');
  tr.className = 'bundle-siblings-row';
  // colspan=18: 17 desktop columns + 1 mobile-card-cell (v0.27.7 added the
  // Image column). The cell spans the full table width so the panel reads as
  // detail belonging to the row above.
  tr.innerHTML = `<td colspan="18" class="bundle-siblings-cell">${renderBundleSiblingsInner(p)}</td>`;
  return tr;
}

function renderStats() {
  // v0.15.0: every aggregate filters favorites out via trackedOnly().
  const tracked = trackedOnly();
  const count = tracked.length;
  const active = tracked.filter(isActive).length;
  const inventory = tracked.filter(isInventory).length;
  const finished = tracked.filter(isFinished).length;
  // v0.7.7: spend tiles exclude inventory. Rationale: until you start using
  // a product, treating it as "spent" mixes accounting cash-flow with the
  // app's usage-tracking purpose. Inventory items only contribute to spend
  // metrics once they get a startDate (active or finished). Same exclusion
  // applies to YTD spend and to the dashboard groupAllocatedSpend below.
  const total = tracked
    .filter(p => !isInventory(p))
    .reduce((s, p) => s + (allocatedCost(p) || 0), 0);

  // Year-to-date metrics
  const now = new Date();
  const currentYear = now.getFullYear();
  const yearStart = new Date(currentYear, 0, 1);

  // YTD spend: products purchased AND started using in the current calendar
  // year. Inventory excluded — see comment on `total` above. Falls back to
  // startDate if purchaseDate is missing (legacy rows).
  const ytdSpend = tracked.reduce((s, p) => {
    if (isInventory(p)) return s;
    const purchase = parseLocalDate(p.purchaseDate || p.startDate);
    if (!purchase || purchase.getFullYear() !== currentYear) return s;
    return s + (allocatedCost(p) || 0);
  }, 0);

  // YTD $/day — v0.14.2: was sum-of-per-product-rates which double-counted
  // sequential products (two $5 underarms used in succession over 30 days
  // showed as $0.67/day instead of the true $0.33/day). Now: sum of
  // category-level rates, where each category's rate is total spend on
  // that category divided by the date span its products covered. Summing
  // across categories is correct because categories are typically used in
  // parallel (toothpaste + soap + shampoo all run concurrently), so the
  // sum genuinely represents your daily burn rate across all tracked
  // products. Excludes inventory (no startDate → no rate).
  const typesActiveYTD = new Set();
  for (const p of tracked) {
    if (isInventory(p)) continue;
    const start = parseLocalDate(p.startDate);
    if (!start || start > now) continue;
    const end = p.endDate ? parseLocalDate(p.endDate) : now;
    if (!end || end < yearStart) continue;
    if (p.productType) typesActiveYTD.add(p.productType);
  }
  let ytdPerDay = 0;
  for (const t of typesActiveYTD) {
    const r = categoryDailyRate(t);
    if (r != null && isFinite(r)) ytdPerDay += r;
  }

  // v0.15.1: Rolling 30-day cost. Each tracked non-inventory product
  // contributes its allocatedCost prorated by how many of its lifespan
  // days fall in the [today-30, today] window. Correctly handles
  // sequential same-type products (two $5 underarms back-to-back over
  // 30 days = $10, not $20) and partial-window overlaps. Updates daily
  // as the window rolls forward.
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  let rolling30 = 0;
  for (const p of tracked) {
    if (isInventory(p)) continue;
    const lifespanDays = calcDuration(p);
    if (lifespanDays == null || lifespanDays <= 0) continue;
    const start = parseLocalDate(p.startDate);
    const end = p.endDate ? parseLocalDate(p.endDate) : now;
    if (!start || !end) continue;
    const overlapStart = start > windowStart ? start : windowStart;
    const overlapEnd = end < now ? end : now;
    if (overlapEnd < overlapStart) continue;
    const overlapDays = Math.max(1, Math.round((overlapEnd - overlapStart) / 86400000) + 1);
    const cost = allocatedCost(p);
    if (!isFinite(cost) || cost <= 0) continue;
    rolling30 += (cost / lifespanDays) * Math.min(overlapDays, lifespanDays);
  }

  document.getElementById('stat-count').textContent = count;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-inventory').textContent = inventory;
  document.getElementById('stat-finished').textContent = finished;
  document.getElementById('stat-total').textContent = money(total);
  document.getElementById('stat-ytd-spend').textContent = money(ytdSpend);
  // Top-level stat cards stay at 2 decimals for readability. The dashboard
  // "avg $/day" card still uses moneyFine because it's comparing fine-grained
  // values. See user request v0.7.2.
  document.getElementById('stat-ytd-perday').textContent = money(ytdPerDay);
  // v0.15.1: rolling 30-day cost
  document.getElementById('stat-rolling30').textContent = money(rolling30);
}

/* ---------- v0.25.0 clickable stat tiles → drill-down ---------- */

// Router: count-based stats switch the table view + filter. Amount-based
// stats open the new stat-detail modal listing contributing products.
// YTD daily cost isn't wired (intentionally non-clickable in the HTML).
function handleStatClick(statKey) {
  switch (statKey) {
    case 'count':     setView('table'); setFilter('all');       return;
    case 'active':    setView('table'); setFilter('active');    return;
    case 'inventory': setView('table'); setFilter('inventory'); return;
    case 'finished':  setView('table'); setFilter('finished');  return;
    case 'total':
    case 'ytd':
    case 'rolling30': openStatDetail(statKey); return;
  }
}

// Build the per-product contribution breakdown for an amount-based stat.
// Mirrors the math in renderStats so totals match exactly; the only
// difference is we collect per-product amounts as we go instead of
// summing into a single number. Returned items are pre-sorted descending
// by amount so the biggest contributors surface first.
function computeStatDetail(key) {
  const tracked = trackedOnly();
  if (key === 'total') {
    const items = tracked
      .filter(p => !isInventory(p))
      .map(p => ({ product: p, amount: allocatedCost(p) || 0 }))
      .filter(x => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    return {
      title: 'Total spend breakdown',
      lead: 'Sum of allocated cost across every product you\'ve started using. Bundle items contribute their per-item share. Inventory items are excluded until you start using them.',
      items,
    };
  }
  if (key === 'ytd') {
    const year = new Date().getFullYear();
    const items = tracked
      .filter(p => {
        if (isInventory(p)) return false;
        const purchase = parseLocalDate(p.purchaseDate || p.startDate);
        return purchase && purchase.getFullYear() === year;
      })
      .map(p => ({ product: p, amount: allocatedCost(p) || 0 }))
      .filter(x => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    return {
      title: `${year} spend breakdown`,
      lead: `Products purchased or started in ${year}. Bundle items contribute their per-item share. Inventory items are excluded.`,
      items,
    };
  }
  if (key === 'rolling30') {
    const now = new Date();
    const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    const items = [];
    for (const p of tracked) {
      if (isInventory(p)) continue;
      const lifespanDays = calcDuration(p);
      if (lifespanDays == null || lifespanDays <= 0) continue;
      const start = parseLocalDate(p.startDate);
      const end = p.endDate ? parseLocalDate(p.endDate) : now;
      if (!start || !end) continue;
      const overlapStart = start > windowStart ? start : windowStart;
      const overlapEnd = end < now ? end : now;
      if (overlapEnd < overlapStart) continue;
      const overlapDays = Math.max(1, Math.round((overlapEnd - overlapStart) / 86400000) + 1);
      const cost = allocatedCost(p);
      if (!isFinite(cost) || cost <= 0) continue;
      const contribution = (cost / lifespanDays) * Math.min(overlapDays, lifespanDays);
      if (contribution > 0) items.push({ product: p, amount: contribution });
    }
    items.sort((a, b) => b.amount - a.amount);
    return {
      title: 'Last 30 days breakdown',
      lead: 'Each product\'s proportional contribution to the past 30-day window. A product used for the full 30 days contributes its full pro-rata daily rate × 30; a product used for half the window contributes half.',
      items,
    };
  }
  return null;
}

// Opens the stat-detail dialog with the contributions list. Renders the
// list as buttons so clicking a row opens that product's Edit dialog —
// matches the row-action pattern used by the reorder reminders panel.
function openStatDetail(key) {
  const detail = computeStatDetail(key);
  if (!detail) return;
  showDetailModal(detail);
}

// v0.27.1: shared modal renderer for any "product list with amounts"
// drill-down. Used by openStatDetail (stat tile clicks) and
// openTrendDrillDown (trend banner clicks). The detail shape:
//   { title, lead, items: [{ product, amount, amountLabel?, subline? }],
//     hideTotal?: boolean, totalLabel?: string }
// `amountLabel` lets a caller override the formatted amount (e.g. "92 days"
// for a duration-based drill-down). `subline` overrides the default
// "type · date" sub line. `hideTotal` skips the Total bar when the
// numbers don't meaningfully sum (e.g. listing $/day rates).
function showDetailModal(detail) {
  if (!detail) return;
  const dlg = document.getElementById('stat-detail-dialog');
  const titleEl = document.getElementById('stat-detail-title');
  const leadEl = document.getElementById('stat-detail-lead');
  const totalEl = document.getElementById('stat-detail-total');
  const listEl = document.getElementById('stat-detail-list');
  const emptyEl = document.getElementById('stat-detail-empty');
  if (!dlg || !titleEl || !leadEl || !totalEl || !listEl) return;

  titleEl.textContent = detail.title;
  leadEl.textContent = detail.lead;

  if (!detail.items || detail.items.length === 0) {
    totalEl.hidden = true;
    listEl.innerHTML = '';
    if (emptyEl) emptyEl.hidden = false;
  } else {
    if (detail.hideTotal) {
      totalEl.hidden = true;
    } else {
      const total = detail.items.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      totalEl.hidden = false;
      const totalLabel = detail.totalLabel || 'Total';
      totalEl.innerHTML = `<span class="stat-detail-total-label">${escapeHtml(totalLabel)}</span><span class="stat-detail-total-value">${escapeHtml(money(total))}</span>`;
    }
    if (emptyEl) emptyEl.hidden = true;
    listEl.innerHTML = detail.items.map(({ product: p, amount, amountLabel, subline }) => {
      const type = escapeHtml(p.productType || '');
      const datePart = (() => {
        const d = parseLocalDate(p.purchaseDate || p.startDate);
        return d ? formatDate(d.toISOString().slice(0, 10)) : '';
      })();
      const subBits = subline ? escapeHtml(subline) : [type, datePart].filter(Boolean).join(' · ');
      const shownAmount = amountLabel != null ? amountLabel : money(amount);
      return `<button type="button" class="stat-detail-item" data-id="${escapeHtml(p.id)}" title="Click to open ${escapeHtml(p.productName || '')}">
        <div class="stat-detail-item-main">
          <div class="stat-detail-item-name">${escapeHtml(p.productName || '(unnamed)')}</div>
          ${subBits ? `<div class="stat-detail-item-sub">${subBits}</div>` : ''}
        </div>
        <div class="stat-detail-item-amount">${escapeHtml(shownAmount)}</div>
      </button>`;
    }).join('');
  }

  if (!dlg.open) dlg.showModal();
}

function closeStatDetail() {
  const dlg = document.getElementById('stat-detail-dialog');
  if (dlg && dlg.open) dlg.close();
}

// v0.25.2: visual feedback for which stat tile is "selected" based on
// the currently-applied filter. Only meaningful on the Table view — the
// Dashboard / Activity / Favorites views aren't filtered by the row-
// filter system. The Tracked tile is intentionally never highlighted
// because filter='all' is the default state ("everything") and shouldn't
// read as a discrete selection. Count-based filters only — Total / YTD /
// Last 30 days don't apply persistent filters (they open the drill-down
// modal instead).
function applyStatSelectedState() {
  const onTable = currentView === 'table';
  const filterToKey = { active: 'active', inventory: 'inventory', finished: 'finished' };
  const selectedKey = onTable ? filterToKey[currentFilter] : null;

  for (const tile of document.querySelectorAll('.stats-bar button.stat[data-stat-key]')) {
    tile.classList.toggle('is-selected', !!selectedKey && tile.dataset.statKey === selectedKey);
  }

  applyFilterIndicator();
}

// v0.25.2: small pill next to the view-tabs showing what subset of
// products is being displayed. Visible only when on the Table view AND
// the filter is something other than 'all'. Clicking the inline X
// clears the filter back to 'all'.
function applyFilterIndicator() {
  const indicator = document.getElementById('filter-indicator');
  const nameEl = document.getElementById('filter-indicator-name');
  if (!indicator || !nameEl) return;
  const labels = { active: 'Active', inventory: 'Inventory', finished: 'Finished' };
  const label = currentView === 'table' ? labels[currentFilter] : null;
  if (label) {
    nameEl.textContent = label;
    indicator.hidden = false;
  } else {
    indicator.hidden = true;
  }
}

/* ---------- dashboard ---------- */

async function renderDashboard() {
  const emptyEl = document.getElementById('dash-empty');
  const chartsWrap = document.querySelector('.dash-charts');
  const cardsWrap = document.querySelector('.dash-cards');
  if (!emptyEl || !chartsWrap || !cardsWrap) return; // dashboard not in DOM (shouldn't happen, defensive)

  const hasData = products.length > 0;
  emptyEl.hidden = hasData;
  chartsWrap.hidden = !hasData;
  cardsWrap.hidden = !hasData;

  renderDashCards();

  // Only actually draw charts when dashboard is visible — avoids laying out into zero-height canvases
  // which causes Chart.js to render at odd sizes. We also re-render on tab switch.
  if (currentView === 'dashboard' && hasData) {
    // v0.17.8: lazy-load Chart.js on first dashboard render. Subsequent calls
    // resolve instantly via the cached module. ensureChart() is idempotent
    // so re-rendering on tab switch / data update is fine.
    await ensureChart();
    renderChartByType();
    renderChartByStore();
    renderChartFinishedByMonth();
    renderChartPerDayByType();
    renderChartCountByType();
    renderChartLongestRunning();
    // v0.30.0: configurable month-by-month series (cost, $/day, lifespan).
    syncTimeSeriesControls();
    renderTimeSeriesCharts();
  }
}

function renderDashCards() {
  // Avg $/day across active products that have a meaningful value
  const activePerDays = products
    .filter(isActive)
    .map(p => calcCostPerDay(p))
    .filter(v => v != null && isFinite(v) && v > 0);
  const avgPerDay = activePerDays.length
    ? activePerDays.reduce((s, v) => s + v, 0) / activePerDays.length
    : null;
  document.getElementById('dash-avg-per-day').textContent =
    avgPerDay != null ? moneyFine(avgPerDay) : '—';

  // Avg lifespan of finished products
  const finishedDurations = products
    .filter(p => p.endDate)
    .map(p => calcDuration(p))
    .filter(v => v != null && isFinite(v) && v > 0);
  const avgLifespan = finishedDurations.length
    ? finishedDurations.reduce((s, v) => s + v, 0) / finishedDurations.length
    : null;
  document.getElementById('dash-avg-lifespan').textContent =
    avgLifespan != null ? `${Math.round(avgLifespan)} day${Math.round(avgLifespan) === 1 ? '' : 's'}` : '—';

  // Top category + store by allocated spend
  const byType = groupAllocatedSpend(p => p.productType || 'Unknown');
  const byStore = groupAllocatedSpend(p => p.store || 'Unknown');
  const topType = topEntry(byType);
  const topStore = topEntry(byStore);
  document.getElementById('dash-top-category').textContent =
    topType ? `${topType[0]} (${money(topType[1])})` : '—';
  document.getElementById('dash-top-store').textContent =
    topStore ? `${topStore[0]} (${money(topStore[1])})` : '—';
}

function groupAllocatedSpend(keyFn) {
  // Inventory items are excluded from all spend aggregations (see renderStats
  // comment for rationale). v0.15.0: favorites also excluded.
  const map = new Map();
  for (const p of trackedOnly()) {
    if (isInventory(p)) continue;
    const k = keyFn(p);
    if (!k) continue;
    const v = allocatedCost(p) || 0;
    map.set(k, (map.get(k) || 0) + v);
  }
  return map;
}

function topEntry(map) {
  let best = null;
  for (const [k, v] of map) {
    if (v <= 0) continue;
    if (!best || v > best[1]) best = [k, v];
  }
  return best;
}

function sortedEntriesDesc(map) {
  return [...map.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}

function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); charts[key] = null; }
}

function renderChartByType() {
  const entries = sortedEntriesDesc(groupAllocatedSpend(p => p.productType || 'Unknown'));
  destroyChart('byType');
  if (entries.length === 0) return;
  const labels = entries.map(([k]) => k);
  const values = entries.map(([, v]) => round2(v));
  const colors = labels.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]);

  charts.byType = new Chart(document.getElementById('chart-by-type'), {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderColor: '#fff', borderWidth: 2 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.label}: ${money(ctx.parsed)}`
          }
        }
      },
      cutout: '55%'
    }
  });
}

function renderChartByStore() {
  const entries = sortedEntriesDesc(groupAllocatedSpend(p => p.store || 'Unknown'));
  destroyChart('byStore');
  if (entries.length === 0) return;
  const labels = entries.map(([k]) => k);
  const values = entries.map(([, v]) => round2(v));

  charts.byStore = new Chart(document.getElementById('chart-by-store'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: '#2b5fd9', borderRadius: 4 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => money(ctx.parsed.x) } }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { callback: v => money(v) },
          grid: { color: '#eef1f7' }
        },
        y: { grid: { display: false } }
      }
    }
  });
}

function renderChartFinishedByMonth() {
  // Last 12 months bucketed by endDate. Products without endDate are ignored.
  const now = new Date();
  const buckets = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString(undefined, { month: 'short', year: '2-digit' }),
      count: 0
    });
  }
  const bucketIndex = new Map(buckets.map((b, i) => [b.key, i]));

  for (const p of products) {
    if (!p.endDate) continue;
    const d = new Date(p.endDate);
    if (isNaN(d)) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const idx = bucketIndex.get(key);
    if (idx != null) buckets[idx].count += 1;
  }

  destroyChart('finishedByMonth');
  charts.finishedByMonth = new Chart(document.getElementById('chart-finished-per-month'), {
    type: 'bar',
    data: {
      labels: buckets.map(b => b.label),
      datasets: [{ data: buckets.map(b => b.count), backgroundColor: '#2d8a5f', borderRadius: 4 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} finished` } }
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, stepSize: 1 },
          grid: { color: '#eef1f7' }
        }
      }
    }
  });
}

function round2(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }

/* ---------- v0.30.0 configurable time-series charts ----------
 * Three month-by-month charts on the Dashboard, each with a switchable chart
 * type (line / area / bar) and time range (6M / 12M / 24M / All):
 *
 *   costPerMonth  — what you spent each month, bucketed by purchase date.
 *   avgPerDay     — average daily burn rate during each month (amortized).
 *   avgLifespan   — average lifespan of products finished in each month.
 *
 * All three share one renderer (renderTimeSeriesChart) driven by the
 * TIMESERIES_CHARTS config, so adding a fourth series later is a config entry
 * plus a compute function — not another bespoke chart function.
 */

const MS_PER_DAY = 86400000;

// Month buckets ending with the current month. `start` is inclusive, `end`
// exclusive, so overlap math never double-counts a boundary day.
function monthBuckets(months) {
  const now = new Date();
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    out.push({
      key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`,
      label: start.toLocaleString(undefined, { month: 'short', year: '2-digit' }),
      start,
      end,
      days: Math.round((end - start) / MS_PER_DAY),
    });
  }
  return out;
}

// Turn a pref value into a concrete month count. 'all' spans from the earliest
// date on any tracked product to now, capped at 10 years so a stray typo'd date
// (e.g. year 1999) can't render thousands of buckets.
function resolveMonthCount(months) {
  if (months !== 'all') {
    const n = Number(months);
    return isFinite(n) && n > 0 ? Math.floor(n) : 12;
  }
  let earliest = null;
  for (const p of trackedOnly()) {
    for (const raw of [p.purchaseDate, p.startDate, p.endDate]) {
      const d = parseLocalDate(raw);
      if (d && (!earliest || d < earliest)) earliest = d;
    }
  }
  if (!earliest) return 12;
  const now = new Date();
  const span = (now.getFullYear() - earliest.getFullYear()) * 12
    + (now.getMonth() - earliest.getMonth()) + 1;
  return Math.max(1, Math.min(span, 120));
}

function monthKeyOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// Days of overlap between [aStart, aEnd] (inclusive end) and [bStart, bEnd)
// (exclusive end). Used to spread a product's daily rate across the months its
// lifespan touches.
function overlapDays(aStart, aEnd, bStart, bEnd) {
  const start = Math.max(aStart.getTime(), bStart.getTime());
  const end = Math.min(aEnd.getTime() + MS_PER_DAY, bEnd.getTime());
  if (end <= start) return 0;
  return (end - start) / MS_PER_DAY;
}

// How many days of a bucket have actually elapsed. Full month for past buckets;
// days-so-far for the current month, so a partial month isn't averaged against
// days that haven't happened yet (which would understate the current rate).
function elapsedDaysInBucket(b) {
  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const end = Math.min(b.end.getTime(), todayEnd.getTime());
  const days = (end - b.start.getTime()) / MS_PER_DAY;
  return days > 0 ? days : b.days;
}

// Money out the door per month, by purchase date (falling back to start date
// for rows entered without one). Inventory IS included here — you paid for it
// that month even if you haven't opened it yet. That's deliberately different
// from groupAllocatedSpend, which excludes inventory because it answers a
// usage-cost question rather than a cash-spent one.
function seriesCostPerMonth(buckets) {
  const vals = buckets.map(() => 0);
  const idx = new Map(buckets.map((b, i) => [b.key, i]));
  let any = false;
  for (const p of trackedOnly()) {
    const d = parseLocalDate(p.purchaseDate || p.startDate);
    if (!d) continue;
    const i = idx.get(monthKeyOf(d));
    if (i == null) continue;
    const c = allocatedCost(p);
    if (!isFinite(c) || c <= 0) continue;
    vals[i] += c;
    any = true;
  }
  if (!any) return null;
  // 0 (not null) for months with no spend — a real "you spent nothing" reading.
  return vals.map(round2);
}

// Average $/day during each month. Every in-use product contributes its
// amortized daily rate (allocatedCost / lifespanDays) for the days its lifespan
// overlaps the month; the month's total is divided by elapsed days. This is the
// same honest-math approach as the rolling 30-day tile (v0.14.2) — sequential
// products of the same type don't double-count the way summing per-product
// $/day would.
function seriesAvgPerDay(buckets) {
  const now = new Date();
  let any = false;
  const vals = buckets.map(b => {
    let total = 0;
    for (const p of trackedOnly()) {
      if (isInventory(p)) continue; // not in use yet → no burn
      const s = parseLocalDate(p.startDate);
      if (!s) continue;
      const e = p.endDate ? parseLocalDate(p.endDate) : now;
      if (!e || e < s) continue;
      const dur = Math.max(1, Math.round((e - s) / MS_PER_DAY));
      const rate = allocatedCost(p) / dur;
      if (!isFinite(rate) || rate <= 0) continue;
      const ov = overlapDays(s, e, b.start, b.end);
      if (ov > 0) total += rate * ov;
    }
    if (total <= 0) return null; // nothing in use that month → gap, not a zero
    any = true;
    return round2(total / elapsedDaysInBucket(b));
  });
  return any ? vals : null;
}

// Average lifespan (days) of products FINISHED in each month, bucketed by end
// date. Months with no finishes are null so the line breaks rather than
// implying an average of zero days.
function seriesAvgLifespan(buckets) {
  const sums = buckets.map(() => 0);
  const counts = buckets.map(() => 0);
  const idx = new Map(buckets.map((b, i) => [b.key, i]));
  let any = false;
  for (const p of trackedOnly()) {
    if (!isFinished(p)) continue;
    const d = parseLocalDate(p.endDate);
    if (!d) continue;
    const i = idx.get(monthKeyOf(d));
    if (i == null) continue;
    const dur = calcDuration(p);
    if (dur == null || !isFinite(dur) || dur <= 0) continue;
    sums[i] += dur;
    counts[i] += 1;
    any = true;
  }
  if (!any) return null;
  return sums.map((s, i) => (counts[i] ? Math.round(s / counts[i]) : null));
}

const TIMESERIES_CHARTS = {
  costPerMonth: {
    canvasId: 'chart-cost-per-month',
    color: '#2b5fd9',
    compute: seriesCostPerMonth,
    format: v => money(v),
    axisFormat: v => money(v),
    emptyText: 'No purchases with a date in this range yet.',
    tooltip: v => `Spent ${money(v)}`,
  },
  avgPerDay: {
    canvasId: 'chart-avg-per-day',
    color: '#2d8a5f',
    compute: seriesAvgPerDay,
    format: v => moneyFine(v),
    axisFormat: v => moneyFine(v),
    emptyText: 'No products in use during this range yet.',
    tooltip: v => `${moneyFine(v)} per day`,
  },
  avgLifespan: {
    canvasId: 'chart-avg-lifespan',
    color: '#7a4ad9',
    compute: seriesAvgLifespan,
    format: v => `${v} days`,
    axisFormat: v => `${v}d`,
    emptyText: 'Finish a few products to see how long they last.',
    tooltip: v => `${v} day${v === 1 ? '' : 's'} average`,
  },
};

// Keep the segmented buttons' pressed state in sync with the stored prefs.
function syncTimeSeriesControls() {
  for (const key of Object.keys(TIMESERIES_CHARTS)) {
    const host = document.querySelector(`.chart-controls[data-chart="${key}"]`);
    if (!host) continue;
    const pref = timeseriesPrefs[key] || TIMESERIES_DEFAULTS[key];
    host.querySelectorAll('.chart-ctl').forEach(btn => {
      const isOn = String(pref[btn.dataset.ctl]) === String(btn.dataset.val);
      btn.classList.toggle('is-active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
  }
}

function saveTimeseriesPrefs() {
  try { localStorage.setItem(TIMESERIES_KEY, JSON.stringify(timeseriesPrefs)); } catch {}
  saveUiPrefsField('timeseriesCharts', timeseriesPrefs);
}

function renderTimeSeriesChart(key) {
  const cfg = TIMESERIES_CHARTS[key];
  if (!cfg) return;
  const canvas = document.getElementById(cfg.canvasId);
  if (!canvas) return;
  const pref = timeseriesPrefs[key] || TIMESERIES_DEFAULTS[key];
  const buckets = monthBuckets(resolveMonthCount(pref.months));
  const values = cfg.compute(buckets);

  destroyChart(key);

  // Empty-state: show a message in place of an axis-only chart.
  const emptyEl = document.getElementById(`${cfg.canvasId}-empty`);
  const hasData = Array.isArray(values) && values.some(v => v != null && v > 0);
  if (emptyEl) {
    emptyEl.hidden = hasData;
    emptyEl.textContent = cfg.emptyText;
  }
  canvas.hidden = !hasData;
  if (!hasData) return;

  const isBar = pref.type === 'bar';
  const isArea = pref.type === 'area';
  // Many buckets + thin bars get unreadable; drop point markers past ~24.
  const dense = buckets.length > 24;

  charts[key] = new Chart(canvas, {
    type: isBar ? 'bar' : 'line',
    data: {
      labels: buckets.map(b => b.label),
      datasets: [{
        data: values,
        backgroundColor: isBar ? cfg.color : hexToRgba(cfg.color, 0.15),
        borderColor: cfg.color,
        borderWidth: isBar ? 0 : 2,
        borderRadius: isBar ? 4 : undefined,
        fill: isArea ? 'origin' : false,
        tension: 0.25,
        pointRadius: isBar || dense ? 0 : 3,
        pointHoverRadius: isBar ? 0 : 5,
        pointBackgroundColor: cfg.color,
        // Bridge single-month gaps so one empty month doesn't split the line
        // into disconnected fragments.
        spanGaps: true,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => (ctx.parsed.y == null ? 'No data' : cfg.tooltip(ctx.parsed.y))
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            autoSkip: true,
            maxRotation: 0,
            // With a long range, thin the labels so they don't collide.
            maxTicksLimit: dense ? 12 : 24,
          }
        },
        y: {
          beginAtZero: true,
          grid: { color: '#eef1f7' },
          ticks: { callback: v => cfg.axisFormat(v) }
        }
      }
    }
  });
}

function renderTimeSeriesCharts() {
  for (const key of Object.keys(TIMESERIES_CHARTS)) renderTimeSeriesChart(key);
}

// #rrggbb → rgba() so area fills can be translucent without a second palette.
function hexToRgba(hex, alpha) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}

/* ---------- v0.7.12 trends panel ----------
 * One rotating "insight" line above the stats bar. Two layers:
 *   1) Real-data insights computed from the user's products. Each generator
 *      returns a string when its conditions are met, otherwise null. We
 *      shuffle the order on each page load so different insights surface
 *      across reloads (per user batch-6 answer #2).
 *   2) Cold-start "Did you know" facts keyed by product type, used when no
 *      generator can fire (not enough data). Pulled from a static curated
 *      corpus tied to a product type the user actually has.
 * Computed once per page load and cached so Firestore snapshot updates
 * don't re-roll the insight mid-session. Reset on sign-out.
 */

const COLD_START_FACTS = {
  Underarm: [
    "Most antiperspirants take a few days of consistent use before they hit peak effectiveness.",
    "A standard stick deodorant lasts 2–3 months with daily use.",
    "Aluminum-free deodorants typically wear off faster — many users report 3–5 hours of coverage."
  ],
  Toothbrush: [
    "Toothbrushes should be replaced every 3 months — sooner if you've been sick.",
    "Frayed bristles clean up to 30% less effectively than fresh ones.",
    "An average person spends roughly 38 days of their life brushing their teeth."
  ],
  Toothpaste: [
    "A typical 4oz tube lasts about 30 days for one person brushing twice daily.",
    "Most dentists recommend a pea-sized amount per brush — about 0.25 grams.",
    "Whitening toothpastes generally need 2–6 weeks of consistent use to show visible results."
  ],
  Floss: [
    "A 50m roll is about 165 single-use lengths — roughly 2 months of daily flossing.",
    "Waxed floss glides between tight teeth more easily but may catch less plaque than unwaxed.",
    "Storing floss in a humid bathroom can degrade the wax coating faster than you'd expect."
  ],
  Mouthwash: [
    "Most mouthwashes have a 2–3 year unopened shelf life and about a year after opening.",
    "Alcohol-based rinses can dry out oral tissue with prolonged daily use — alternate days helps.",
    "Therapeutic mouthwashes work best 30 minutes after brushing, not immediately after."
  ],
  Facewash: [
    "A standard pump bottle delivers about 1.5–2ml per pump — roughly 150 uses per 8oz bottle.",
    "Most face washes are formulated to work in 30–60 seconds of contact time.",
    "Cleansers with active ingredients can lose potency 6–12 months after first opening."
  ],
  Shampoo: [
    "A 12oz bottle lasts about 2 months for daily use — longer for shorter hair.",
    "Most shampoos are 75–80% water by volume.",
    "Sulfate-free shampoos lather less but tend to last about the same number of washes."
  ],
  Soap: [
    "An 8oz bar lasts about 4 weeks for one person showering daily.",
    "A liquid soap pump is roughly 1.5ml — about 250 pumps per 8oz bottle.",
    "Glycerin soaps melt faster in humid bathrooms — store on a draining dish to extend life."
  ]
};

// v0.27.1: each generator now returns an object {text, kind, payload}
// (or null). The `kind` identifies the trend type; the `payload` carries
// the data needed to re-compute the drill-down list at click time.
// Generators get shuffled per page load so the same one doesn't always win.
const INSIGHT_GENERATORS = [
  // Most-spent category
  function topSpendCategory(ps) {
    const used = ps.filter(p => !isInventory(p));
    if (used.length < 3) return null;
    const map = new Map();
    for (const p of used) {
      const k = p.productType || 'Unknown';
      map.set(k, (map.get(k) || 0) + (allocatedCost(p) || 0));
    }
    const top = topEntry(map);
    if (!top || top[1] <= 0) return null;
    const count = used.filter(p => p.productType === top[0]).length;
    return {
      text: `You've spent the most on ${top[0]} so far — ${money(top[1])} across ${count} item${count === 1 ? '' : 's'}.`,
      kind: 'topSpend',
      payload: { productType: top[0] },
    };
  },
  // Longest currently active product
  function longestActive(ps) {
    const active = ps.filter(isActive)
      .map(p => ({ p, dur: calcDuration(p) }))
      .filter(x => x.dur != null && x.dur >= 7)
      .sort((a, b) => b.dur - a.dur);
    if (active.length === 0) return null;
    const x = active[0];
    return {
      text: `${x.p.productName} has been going for ${x.dur} days and counting — your longest active product right now.`,
      kind: 'longestActive',
      payload: { productId: x.p.id },
    };
  },
  // Recently finished products
  function recentlyFinished(ps) {
    const now = new Date();
    const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    const recent = ps.filter(p => {
      if (!p.endDate) return false;
      const d = parseLocalDate(p.endDate);
      return d && d >= cutoff;
    });
    if (recent.length < 2) return null;
    return {
      text: `You've finished ${recent.length} products in the last 30 days.`,
      kind: 'recentlyFinished',
      payload: { cutoffDays: 30 },
    };
  },
  // Highest per-day burn category — v0.7.18: finished products only.
  // Active products are still in progress; their `calcCostPerDay` uses today
  // as the endpoint, which inflates the rate with not-yet-final data.
  // Inventory has no startDate so it's already excluded by calcCostPerDay,
  // but we filter explicitly to keep the rule self-evident in the code.
  function topPerDayCategory(ps) {
    // v0.14.2: use categoryDailyRate (corrects sequential-product inflation)
    // instead of summing per-product rates. Still requires 3+ finished
    // products as the min-data threshold so this only fires when there's
    // real data to compute against.
    const finished = ps.filter(isFinished);
    if (finished.length < 3) return null;
    const types = new Set();
    for (const p of ps) {
      if (!isInventory(p) && p.productType) types.add(p.productType);
    }
    let bestType = null;
    let bestRate = 0;
    for (const t of types) {
      const r = categoryDailyRate(t, ps);
      if (r != null && isFinite(r) && r > bestRate) {
        bestRate = r;
        bestType = t;
      }
    }
    if (!bestType || bestRate <= 0) return null;
    return {
      text: `${bestType} is your highest daily-cost category, burning ${moneyFine(bestRate)} per day.`,
      kind: 'topPerDay',
      payload: { productType: bestType },
    };
  },
  // Inventory pile-up
  function inventoryPileUp(ps) {
    const inv = ps.filter(isInventory).length;
    if (inv < 3) return null;
    return {
      text: `You have ${inv} item${inv === 1 ? '' : 's'} sitting in inventory — give one a Start date when you crack it open to start tracking its lifespan.`,
      kind: 'inventoryPileUp',
      payload: {},
    };
  }
];

function pickRealInsight(ps) {
  // Shuffle generator order each call so reloads surface different insights.
  // v0.27.1: generators now return {text, kind, payload} objects (or null).
  const gens = [...INSIGHT_GENERATORS].sort(() => Math.random() - 0.5);
  for (const gen of gens) {
    const result = gen(ps);
    if (result) return result;
  }
  return null;
}

function pickColdStartFact(ps) {
  if (ps.length === 0) return null;
  const counts = new Map();
  for (const p of ps) {
    const t = p.productType;
    if (!t) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  for (const [type] of ranked) {
    const facts = COLD_START_FACTS[type];
    if (facts && facts.length) {
      return {
        text: facts[Math.floor(Math.random() * facts.length)],
        kind: 'cold',
        payload: { productType: type },
      };
    }
  }
  return null;
}

// Cache state: undefined = not yet computed (waiting for first non-empty
// products snapshot); null = computed and got nothing; object = result.
// Reset to undefined on sign-out so the next sign-in re-rolls a fresh
// insight rather than reusing a stale one.
let trendInsightCache;

function computeTrendInsight() {
  // v0.15.0: trends always operate on tracked products only — favorites are
  // catalog references, not data the user has insights about.
  // v0.27.1: generators + cold-start return the full {text, kind, payload}
  // object now, so we just pass through.
  const ps = trackedOnly();
  const real = pickRealInsight(ps);
  if (real) return real;
  const cold = pickColdStartFact(ps);
  if (cold) return cold;
  return null;
}

// v0.27.1: kinds that have a drill-down available. Cold-start facts don't
// (they're educational tidbits, not data-backed insights).
const TREND_DRILLDOWN_KINDS = new Set(['topSpend', 'longestActive', 'recentlyFinished', 'topPerDay', 'inventoryPileUp']);

function renderTrendsPanel() {
  const panel = document.getElementById('trends-panel');
  if (!panel) return;
  // Compute the insight on the FIRST render that has products. Subsequent
  // renders (from snapshot updates, view switches, etc.) reuse the cached
  // value — the panel doesn't re-roll mid-session.
  if (trendInsightCache === undefined && products.length > 0) {
    trendInsightCache = computeTrendInsight();
  }
  const insight = trendInsightCache;
  if (!insight) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }
  panel.hidden = false;
  const isCold = insight.kind === 'cold';
  const tagLabel = isCold ? 'Did you know' : 'Trend';
  const tagClass = isCold ? 'trends-tag trends-tag-cold' : 'trends-tag';
  // v0.27.1: render as a button when a drill-down is available so the
  // user gets a hover/focus cue + keyboard support. Cold facts stay as
  // a plain <div> since there's nothing to drill into.
  const drillable = TREND_DRILLDOWN_KINDS.has(insight.kind);
  const inner = `<span class="${tagClass}">${tagLabel}</span><span class="trends-text">${escapeHtml(insight.text)}</span>${drillable ? '<span class="trends-chevron" aria-hidden="true">&rsaquo;</span>' : ''}`;
  if (drillable) {
    panel.innerHTML = `<button type="button" class="trends-button" id="trends-button" title="See the details behind this trend">${inner}</button>`;
  } else {
    panel.innerHTML = inner;
  }
}

// v0.27.1: open the trend drill-down. Routes by kind:
//   - topSpend / topPerDay → list products in that category with their
//     allocated cost or $/day, sorted descending.
//   - longestActive → directly open the Edit dialog for that product
//     (single-product modal would be weird).
//   - recentlyFinished → list products finished in the window, sorted
//     by end date (newest first), with duration as the amount column.
//   - inventoryPileUp → list all current inventory items.
function openTrendDrillDown(insight) {
  if (!insight || !TREND_DRILLDOWN_KINDS.has(insight.kind)) return;
  const tracked = trackedOnly();

  if (insight.kind === 'longestActive') {
    const id = insight.payload?.productId;
    const p = tracked.find(x => x.id === id);
    if (p) openEditDialog(p.id);
    return;
  }

  let detail = null;

  if (insight.kind === 'topSpend') {
    const type = insight.payload?.productType;
    const items = tracked
      .filter(p => p.productType === type && !isInventory(p))
      .map(p => ({ product: p, amount: allocatedCost(p) || 0 }))
      .filter(x => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    detail = {
      title: `Spend breakdown — ${type}`,
      lead: `Products in the ${type} category and their share of your total spend on this type. Bundle items contribute their per-item share. Inventory items are excluded.`,
      items,
    };
  } else if (insight.kind === 'topPerDay') {
    const type = insight.payload?.productType;
    // For "highest daily-cost category" we show per-product $/day rates
    // for the finished products in that category. The category-level rate
    // shown in the trend banner is a different number (uses
    // categoryDailyRate to avoid sequential-product inflation), but
    // per-product is what's intuitive to drill into.
    const items = tracked
      .filter(p => p.productType === type && isFinished(p))
      .map(p => ({ product: p, amount: calcCostPerDay(p) || 0 }))
      .filter(x => x.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .map(x => ({ ...x, amountLabel: `${moneyFine(x.amount)}/day` }));
    detail = {
      title: `Daily burn — ${type}`,
      lead: `Finished products in the ${type} category and their effective $/day (cost divided by lifespan). The category-level rate shown in the banner uses a slightly different calculation that avoids double-counting sequential products of the same type.`,
      items,
      hideTotal: true,
    };
  } else if (insight.kind === 'recentlyFinished') {
    const days = insight.payload?.cutoffDays || 30;
    const cutoff = new Date(Date.now() - days * 86400000);
    const items = tracked
      .filter(p => {
        if (!p.endDate) return false;
        const d = parseLocalDate(p.endDate);
        return d && d >= cutoff;
      })
      .map(p => {
        const dur = calcDuration(p);
        const endStr = formatDate(p.endDate);
        return {
          product: p,
          amount: dur || 0,
          amountLabel: dur != null ? `${dur} days` : '—',
          subline: `${p.productType || ''} · ended ${endStr}`,
        };
      })
      .sort((a, b) => parseLocalDate(b.product.endDate) - parseLocalDate(a.product.endDate));
    detail = {
      title: `Finished in the last ${days} days`,
      lead: `Products you marked as finished within this window. The right-side column shows the total lifespan from start date to end date.`,
      items,
      hideTotal: true,
    };
  } else if (insight.kind === 'inventoryPileUp') {
    const items = tracked
      .filter(isInventory)
      .map(p => ({
        product: p,
        amount: allocatedCost(p) || 0,
        subline: `${p.productType || ''}${p.purchaseDate ? ` · bought ${formatDate(p.purchaseDate)}` : ''}`,
      }));
    detail = {
      title: 'In your inventory',
      lead: 'Products you\'ve purchased but haven\'t started using yet. Tap any row to open the product. To start tracking lifespan, set a Start date or tap the Start button on the row in the Table view.',
      items,
      totalLabel: 'Inventory value',
    };
  }

  if (detail) showDetailModal(detail);
}

/* v0.10.0 — Reorder reminders. For each active product, look at the average
 * lifespan of all finished products of the same productType. When the active
 * one is at or past ~85% of that average, surface it. Sorted by progress
 * descending so the most urgent show first; capped at 5 to keep the panel
 * compact. Hides entirely when no products meet the threshold.
 *
 * v0.36.0: a product may carry its own `reminderDays`, which replaces that
 * average for that one product and is the only path that does not require the
 * type to have 2 finished examples. Everything downstream is untouched, so the
 * 85% lead time and the unopened-spare rule apply identically either way. */
const REMINDER_THRESHOLD = 0.85;
const REMINDER_MAX = 5;

function computeReorderReminders() {
  // Build a map of productType → mean finished lifespan (in days). Skip types
  // with too few finished examples to be meaningful.
  const lifespans = new Map(); // type → [duration, ...]
  for (const p of products) {
    if (!isFinished(p)) continue;
    const d = calcDuration(p);
    if (d == null || !isFinite(d) || d <= 0) continue;
    const k = p.productType || '';
    if (!k) continue;
    if (!lifespans.has(k)) lifespans.set(k, []);
    lifespans.get(k).push(d);
  }
  const meanLifespan = new Map();
  for (const [k, arr] of lifespans) {
    if (arr.length < 2) continue; // need at least 2 finished examples
    const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
    meanLifespan.set(k, mean);
  }

  // v0.36.1: a spare is an UNOPENED unit of the type, and having one keeps the
  // reminder quiet. This is the v0.27.3 rule again. v0.27.8 counted open units
  // as spares too (2+ on hand = quiet). For one open unit that gave exactly the
  // same answer as before, so it never brought a reminder back; all it did was
  // silence two open units that were both running out. Mirrors the worker's
  // computeReminders (v0.4.1) so the panel and the email surface the same set.
  const typesWithSpare = new Set();
  for (const p of products) {
    if (isInventory(p) && p.productType) typesWithSpare.add(p.productType);
  }

  const reminders = [];
  for (const p of products) {
    if (!isActive(p)) continue;
    const k = p.productType || '';
    if (typesWithSpare.has(k)) continue; // v0.36.1: an unopened spare exists
    // v0.36.0: a manual reminderDays stands in for the type's learned mean, and
    // skips the 2-finished requirement above. Deliberately checked AFTER the
    // spare check: owning a spare is still a reason to stay quiet, so
    // the override buys a product a reminder it could not otherwise get, not an
    // exemption from every rule.
    const manual = parseReminderDays(p.reminderDays);
    const mean = manual != null ? manual : meanLifespan.get(k);
    if (mean == null) continue;
    const dur = calcDuration(p);
    if (dur == null) continue;
    const ratio = dur / mean;
    if (ratio < REMINDER_THRESHOLD) continue;
    reminders.push({
      product: p,
      currentDays: dur,
      meanDays: Math.round(mean),
      ratio,
      pastDue: ratio >= 1,
      // v0.36.0: lets the panel avoid calling a hand-entered figure an average.
      manualInterval: manual != null
    });
  }
  reminders.sort((a, b) => b.ratio - a.ratio);
  return reminders.slice(0, REMINDER_MAX);
}

function renderReorderReminders() {
  const panel = document.getElementById('reminders-panel');
  if (!panel) return;
  const reminders = computeReorderReminders();
  if (reminders.length === 0) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }
  // v0.36.0: where the figure came from has to be visible. "20d of ~60d avg" is
  // misleading for a product whose type has no finished history and therefore no
  // average: that 60 is the number the user typed in.
  const items = reminders.map(r => {
    const remaining = r.meanDays - r.currentDays;
    const pastLabel = r.manualInterval ? 'd over' : 'd past avg';
    const status = r.pastDue
      ? `<span class="reminder-status reminder-status-past">${Math.abs(remaining)}${pastLabel}</span>`
      : `<span class="reminder-status">~${remaining}d left</span>`;
    const basis = r.manualInterval
      ? `${r.currentDays}d of ${r.meanDays}d expected <span class="reminder-source">your own interval</span>`
      : `${r.currentDays}d of ~${r.meanDays}d avg`;
    return `<button type="button" class="reminder-item" data-id="${r.product.id}" title="Click to open ${escapeHtml(r.product.productName)}">
      <span class="reminder-name">${escapeHtml(r.product.productName)}</span>
      <span class="reminder-progress">${basis}</span>
      ${status}
    </button>`;
  }).join('');
  // v0.36.0: with only hand-set rows showing there may be no average anywhere,
  // so the heading must not credit one.
  const basisLabel = reminders.every(r => r.manualInterval)
    ? 'Based on the lifespans you set'
    : reminders.some(r => r.manualInterval)
      ? 'Based on your past lifespan averages, and the lifespans you set'
      : 'Based on your past lifespan averages';
  panel.hidden = false;
  panel.innerHTML = `
    <div class="reminders-head">
      <span class="reminders-tag">Reorder soon</span>
      <span class="reminders-sub">${basisLabel}</span>
    </div>
    <div class="reminders-list">${items}</div>
  `;
}

// ═════════════════════════════════════════════════════════════════════
// v0.21.0 — RECALL ALERTS (FDA Enforcement Reports API)
// Minimal v1: client-side check on app load, brand match against FDA
// drug-enforcement endpoint, 24h localStorage cache, in-app banner with
// Dismiss / View details. No email side yet (that would be v2 server-
// side cron). Brand-only matching is noisy — we surface as "possibly
// affects you" rather than confident hits.
// ═════════════════════════════════════════════════════════════════════

const RECALL_CACHE_KEY = 'usage.recallCheck.v1';
const RECALL_DISMISSED_KEY = 'usage.recallDismissed.v1';
const RECALL_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const RECALL_MAX_AGE_MONTHS = 12; // ignore recalls older than 1 year
const RECALL_FETCH_DELAY_MS = 200; // between per-brand API calls
const RECALL_MAX_PER_BRAND = 10; // limit API page size

// In-memory mirror of the dismissed set. Loaded once on first access,
// persisted to localStorage on every change. Stored as a JSON array of
// recall_number strings.
let _dismissedRecallsCache = null;
function getDismissedRecalls() {
  if (_dismissedRecallsCache) return _dismissedRecallsCache;
  try {
    const raw = localStorage.getItem(RECALL_DISMISSED_KEY);
    _dismissedRecallsCache = new Set(raw ? JSON.parse(raw) : []);
  } catch {
    _dismissedRecallsCache = new Set();
  }
  return _dismissedRecallsCache;
}
function saveDismissedRecalls() {
  if (!_dismissedRecallsCache) return;
  try {
    localStorage.setItem(RECALL_DISMISSED_KEY, JSON.stringify([..._dismissedRecallsCache]));
  } catch {}
}

// Read the 24h cache. Returns the cached array if valid; null otherwise.
function readRecallCache() {
  try {
    const raw = localStorage.getItem(RECALL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.checkedAt) return null;
    if (Date.now() - parsed.checkedAt > RECALL_CACHE_TTL_MS) return null;
    return Array.isArray(parsed.recalls) ? parsed.recalls : [];
  } catch { return null; }
}
function writeRecallCache(recalls) {
  try {
    localStorage.setItem(RECALL_CACHE_KEY, JSON.stringify({
      checkedAt: Date.now(),
      recalls,
    }));
  } catch {}
}

// FDA recall_initiation_date is "YYYYMMDD" — parse to a Date in local
// timezone so age-in-months math is sane.
function parseFdaDate(s) {
  if (!s) return null;
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(s).trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Build the FDA Reports details URL for a given recall_number. The
// public-facing IRES portal has slightly different URL conventions for
// drug vs food vs device, but the /Recalls/ entry point handles routing.
function fdaRecallUrl(recallNumber) {
  return `https://www.accessdata.fda.gov/scripts/ires/index.cfm?Product=${encodeURIComponent(recallNumber || '')}`;
}

// Severity tier label + CSS class suffix.
function recallSeverityInfo(classification) {
  const c = String(classification || '').toLowerCase();
  if (c.includes('class i') && !c.includes('class ii') && !c.includes('class iii')) {
    return { label: 'Class I · severe', cls: 'recall-severe' };
  }
  if (c.includes('class ii')) return { label: 'Class II · moderate', cls: 'recall-moderate' };
  if (c.includes('class iii')) return { label: 'Class III · low', cls: 'recall-low' };
  return { label: 'Recall', cls: 'recall-moderate' };
}

// Query FDA's drug enforcement endpoint for a single brand. Returns an
// array of recall records (possibly empty). 404 from FDA = "no matches"
// which is a successful negative — return [] not throw.
async function fetchRecallsForBrand(brand) {
  const safeBrand = String(brand || '').trim();
  if (!safeBrand) return [];
  // FDA Elasticsearch syntax: quote the value, escape inner quotes by
  // dropping them entirely (rare in brand names; safer than escaping).
  const query = `recalling_firm:"${safeBrand.replace(/"/g, '')}"`;
  const url = `https://api.fda.gov/drug/enforcement.json?search=${encodeURIComponent(query)}&limit=${RECALL_MAX_PER_BRAND}`;
  try {
    const resp = await fetch(url);
    if (resp.status === 404) return [];
    if (!resp.ok) {
      console.warn(`FDA recall check failed for "${safeBrand}": ${resp.status}`);
      return [];
    }
    const data = await resp.json();
    return Array.isArray(data.results) ? data.results : [];
  } catch (e) {
    console.warn(`FDA recall fetch error for "${safeBrand}":`, e);
    return [];
  }
}

// Walk the tracked product list, gather unique brands, query FDA for
// each, filter results to "recent + ongoing", de-dupe by recall_number.
// Caches successful results for 24h so the page-load check doesn't
// hammer the API on every visit.
async function checkRecalls() {
  // Honor cache first.
  const cached = readRecallCache();
  if (cached) return cached;

  const brands = new Set();
  for (const p of products) {
    if (isFavorite(p)) continue; // favorites are catalog refs, not tracked usage
    const b = (p.brand || '').trim();
    if (b) brands.add(b);
  }
  if (brands.size === 0) {
    writeRecallCache([]); // still cache the negative result
    return [];
  }

  const matches = [];
  const seen = new Set();
  const cutoff = Date.now() - RECALL_MAX_AGE_MONTHS * 30 * 86400000;

  for (const brand of brands) {
    const results = await fetchRecallsForBrand(brand);
    for (const r of results) {
      if (seen.has(r.recall_number)) continue;
      // Status filter — only "Ongoing" or "Pending"; skip "Terminated" /
      // "Completed". FDA capitalizes inconsistently so case-insensitive.
      const status = String(r.status || '').toLowerCase();
      if (status !== 'ongoing' && status !== 'pending') continue;
      // Age filter — older than RECALL_MAX_AGE_MONTHS gets skipped.
      const date = parseFdaDate(r.recall_initiation_date);
      if (!date || date.getTime() < cutoff) continue;
      seen.add(r.recall_number);
      matches.push({
        recallNumber: r.recall_number || '',
        brand,
        productDescription: r.product_description || '',
        reason: r.reason_for_recall || '',
        date: r.recall_initiation_date || '',
        classification: r.classification || '',
        recallingFirm: r.recalling_firm || '',
        fdaUrl: fdaRecallUrl(r.recall_number),
      });
    }
    // Politeness delay so we don't burn the unauth 240/min quota.
    if (brand !== Array.from(brands).pop()) {
      await new Promise(res => setTimeout(res, RECALL_FETCH_DELAY_MS));
    }
  }

  // Severity order: Class I first, then II, then III.
  matches.sort((a, b) => {
    const ord = c => /class i\b/i.test(c) ? 0 : /class ii\b/i.test(c) ? 1 : 2;
    return ord(a.classification) - ord(b.classification);
  });

  writeRecallCache(matches);
  return matches;
}

// Render the recalls panel based on currently-known matches minus
// dismissals. Hides the panel if everything's been dismissed (or there
// are no matches). Called from kickoffRecallCheck after the API returns
// AND from dismissRecall after a user dismissal.
function renderRecallsPanel() {
  const panel = document.getElementById('recalls-panel');
  if (!panel) return;
  const all = readRecallCache() || [];
  const dismissed = getDismissedRecalls();
  const visible = all.filter(r => !dismissed.has(r.recallNumber));

  if (visible.length === 0) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }

  const items = visible.map(r => {
    const sev = recallSeverityInfo(r.classification);
    const date = parseFdaDate(r.date);
    const dateStr = date ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    // Truncate long product descriptions to keep cards scannable.
    const desc = r.productDescription.length > 140
      ? r.productDescription.slice(0, 140) + '…'
      : r.productDescription;
    return `<article class="recall-item ${sev.cls}">
      <div class="recall-head">
        <span class="recall-severity">${escapeHtml(sev.label)}</span>
        <button type="button" class="recall-dismiss" data-recall-id="${escapeHtml(r.recallNumber)}" title="Dismiss this alert">&times;</button>
      </div>
      <h3 class="recall-brand">${escapeHtml(r.brand)}</h3>
      <p class="recall-product">${escapeHtml(desc)}</p>
      <p class="recall-reason">${escapeHtml(r.reason)}</p>
      <div class="recall-meta">
        ${dateStr ? `Issued ${escapeHtml(dateStr)} · ` : ''}<a href="${escapeHtml(r.fdaUrl)}" target="_blank" rel="noopener">View FDA details &#x2197;</a>
      </div>
    </article>`;
  }).join('');

  panel.hidden = false;
  panel.innerHTML = `
    <div class="recalls-head">
      <div>
        <span class="recalls-tag">Possible recall match</span>
        <span class="recalls-sub">FDA has open recalls for brands in your products. Brand-only matches are imprecise — confirm on the FDA page before acting.</span>
      </div>
      <button type="button" class="recalls-dismiss-all" id="recalls-dismiss-all">Dismiss all</button>
    </div>
    <div class="recalls-list">${items}</div>
  `;
}

// Mark a single recall as dismissed and re-render.
function dismissRecall(recallNumber) {
  if (!recallNumber) return;
  const set = getDismissedRecalls();
  set.add(recallNumber);
  saveDismissedRecalls();
  renderRecallsPanel();
}

// Bulk-dismiss every currently-visible recall.
function dismissAllRecalls() {
  const all = readRecallCache() || [];
  const set = getDismissedRecalls();
  for (const r of all) set.add(r.recallNumber);
  saveDismissedRecalls();
  renderRecallsPanel();
}

// Kicked off after first products snapshot lands. Async fire-and-forget;
// the panel updates whenever the fetch resolves. Falls through silently
// if FDA is unreachable (no panel rendered).
async function kickoffRecallCheck() {
  // v0.22.0: skip FDA in demo mode — sample products are fictional and
  // we don't want demo sessions burning the user's API quota or polluting
  // the demo UI with real recall data. The panel just stays hidden.
  if (isDemoMode) return;
  try {
    await checkRecalls();
    renderRecallsPanel();
  } catch (e) {
    console.warn('Recall check failed:', e);
  }
}

// v0.7.11 charts ---------------------------------------------------------

// $/day by product type — sum of calcCostPerDay across rows in each type.
// Inventory rows have null cost-per-day so they fall through naturally;
// finished rows still contribute (their per-day rate over their lifespan).
function renderChartPerDayByType() {
  // v0.14.2: was sum-of-per-product-rates which double-counted sequential
  // products of the same type. Now uses categoryDailyRate (total cost on
  // the type / span those products covered) — matches user intuition for
  // "$5 underarm × 2 over 30 days = $0.33/day."
  const types = new Set();
  for (const p of trackedOnly()) {
    if (!isInventory(p) && p.productType) types.add(p.productType);
  }
  const map = new Map();
  for (const t of types) {
    const r = categoryDailyRate(t);
    if (r != null && isFinite(r) && r > 0) map.set(t, r);
  }
  const entries = sortedEntriesDesc(map);
  destroyChart('perDayByType');
  if (entries.length === 0) return;
  const labels = entries.map(([k]) => k);
  const values = entries.map(([, v]) => round2(v));
  charts.perDayByType = new Chart(document.getElementById('chart-perday-by-type'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: '#7a4ad9', borderRadius: 4 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${moneyFine(ctx.parsed.x)}/day` } }
      },
      scales: {
        x: { beginAtZero: true, ticks: { callback: v => moneyFine(v) }, grid: { color: '#eef1f7' } },
        y: { grid: { display: false } }
      }
    }
  });
}

// Purchase count by product type — simple histogram, "how often do I buy
// these categories." All products count, including inventory (a purchase
// is a purchase whether or not you've started it).
function renderChartCountByType() {
  const map = new Map();
  for (const p of trackedOnly()) {
    const k = p.productType || 'Unknown';
    map.set(k, (map.get(k) || 0) + 1);
  }
  const entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
  destroyChart('countByType');
  if (entries.length === 0) return;
  const labels = entries.map(([k]) => k);
  const values = entries.map(([, v]) => v);
  charts.countByType = new Chart(document.getElementById('chart-count-by-type'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: '#d98f2b', borderRadius: 4 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.parsed.x} purchase${ctx.parsed.x === 1 ? '' : 's'}` } }
      },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0, stepSize: 1 }, grid: { color: '#eef1f7' } },
        y: { grid: { display: false } }
      }
    }
  });
}

// Longest-running products — combined active + finished, sorted by duration
// descending, top 10. Active rows colored primary, finished rows slate so
// you can see at a glance which are still running. Inventory rows have no
// duration and are excluded.
function renderChartLongestRunning() {
  const rows = trackedOnly()
    .map(p => {
      const dur = calcDuration(p);
      if (dur == null || !isFinite(dur) || dur <= 0) return null;
      return { p, dur, status: isActive(p) ? 'active' : 'finished' };
    })
    .filter(Boolean)
    .sort((a, b) => b.dur - a.dur)
    .slice(0, 10);
  destroyChart('longestRunning');
  if (rows.length === 0) return;
  const labels = rows.map(r => {
    const tag = r.status === 'active' ? ' (active)' : '';
    // Truncate long names to keep the y-axis readable
    const name = r.p.productName || '(unnamed)';
    const trimmed = name.length > 32 ? name.slice(0, 32) + '…' : name;
    return trimmed + tag;
  });
  const values = rows.map(r => r.dur);
  const colors = rows.map(r => r.status === 'active' ? '#2b5fd9' : '#5b6b8a');
  charts.longestRunning = new Chart(document.getElementById('chart-longest-running'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 4 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const r = rows[ctx.dataIndex];
              const noun = r.status === 'active' ? 'running' : 'used';
              return `${ctx.parsed.x} day${ctx.parsed.x === 1 ? '' : 's'} ${noun}`;
            }
          }
        }
      },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0, callback: v => `${v}d` }, grid: { color: '#eef1f7' } },
        y: { grid: { display: false } }
      }
    }
  });
}

/* ---------- view + filter switching ---------- */

// Apply preTaxMode to the DOM. Adds/removes a body class that the CSS uses
// to hide the "w/ Tax" column header + every w/ Tax cell. Renders are
// triggered separately by the caller — this is purely presentational.
function applyPreTaxMode() {
  document.body.classList.toggle('pretax-mode', preTaxMode);
}

// v0.17.0: density mode. CSS-only via body class — no re-render needed.
function applyDensityMode() {
  document.body.classList.toggle('density-compact', densityMode === 'compact');
}

// v0.17.0: column visibility. For each column the user has hidden, set a
// body class .cols-hide-<key> that the CSS uses to display:none both the
// <th> and matching <td>s. NAME and ACTIONS are not part of this set.
function applyColumnVisibility() {
  for (const col of TOGGLEABLE_COLUMNS) {
    document.body.classList.toggle(`cols-hide-${col.key}`, !columnVisibility[col.key]);
  }
}

// v0.17.0: persist column visibility to localStorage. Called on every
// checkbox change. v0.27.0: also mirror to Firestore via uiPrefs so the
// chosen columns follow the user across browsers/devices.
function saveColumnVisibility() {
  try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(columnVisibility)); } catch {}
  saveUiPrefsField('columns', columnVisibility);
}

// v0.17.0: build the dropdown menu rows. One checkbox per toggleable
// column. Wiring is delegated to the parent on('change'). Called once on
// init and again whenever the menu is re-opened (cheap; <20 nodes).
function renderColumnsMenu() {
  const host = document.getElementById('columns-menu-rows');
  if (!host) return;
  host.innerHTML = TOGGLEABLE_COLUMNS.map(col => `
    <label class="columns-menu-row">
      <input type="checkbox" data-col-key="${col.key}" ${columnVisibility[col.key] ? 'checked' : ''}>
      <span>${col.label}</span>
    </label>
  `).join('');
}

// v0.12.0: derive the currency symbol from the active currency for use in
// the dialog's currency-prefix decoration. Intl.NumberFormat → formatToParts
// returns the symbol for the user's locale (so "$" for USD, "€" for EUR,
// "¥" for JPY, etc., respecting where the symbol normally appears).
function currentCurrencySymbol() {
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: 'currency', currency: userCurrency
    }).formatToParts(0);
    const sym = parts.find(p => p.type === 'currency');
    return sym ? sym.value : userCurrency;
  } catch {
    return userCurrency;
  }
}

function applyCurrencySymbol() {
  const sym = currentCurrencySymbol();
  for (const el of document.querySelectorAll('[data-currency-symbol]')) {
    el.textContent = sym;
  }
}

function populateCurrencySelect() {
  const sel = document.getElementById('currency-select');
  if (!sel) return;
  sel.innerHTML = '';
  for (const c of SUPPORTED_CURRENCIES) {
    const sym = (() => {
      try {
        const parts = new Intl.NumberFormat(undefined, {
          style: 'currency', currency: c.code
        }).formatToParts(0);
        const s = parts.find(p => p.type === 'currency');
        return s ? s.value : c.code;
      } catch { return c.code; }
    })();
    const opt = new Option(`${c.code} (${sym}) — ${c.label}`, c.code);
    sel.appendChild(opt);
  }
  sel.value = userCurrency;
}

function setFilter(filter) {
  if (!['all', 'active', 'inventory', 'finished'].includes(filter)) return;
  currentFilter = filter;
  try { localStorage.setItem(FILTER_KEY, filter); } catch {}
  for (const btn of document.querySelectorAll('.row-filter-tab')) {
    const active = btn.dataset.filter === filter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  }
  renderTable();
  // v0.25.2: keep the stat-tile selected highlight + filter-indicator
  // pill in sync. Both are pure visual sync from currentFilter — no
  // additional state needed.
  applyStatSelectedState();
}

function resetFilters() {
  // Reset every axis: row-filter tabs back to "all", chip filters cleared,
  // and (v0.14.0) the search input cleared too. setFilter calls renderTable
  // so we get a redundant render here — fine, cheap.
  activeFilters = {};
  persistActiveFilters();
  searchQuery = '';
  const sb = document.getElementById('row-search');
  if (sb) sb.value = '';
  setFilter('all');
  toast('Filters reset');
}

function setView(view) {
  if (view !== 'table' && view !== 'dashboard' && view !== 'activity' && view !== 'favorites') return;
  currentView = view;
  document.getElementById('view-table').hidden = view !== 'table';
  document.getElementById('view-dashboard').hidden = view !== 'dashboard';
  document.getElementById('view-activity').hidden = view !== 'activity';
  document.getElementById('view-favorites').hidden = view !== 'favorites';
  for (const btn of document.querySelectorAll('.view-tab')) {
    const isActive = btn.dataset.view === view;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  }
  // Dashboard charts must render after the container is visible so Chart.js measures width correctly.
  if (view === 'dashboard') renderDashboard();
  if (view === 'activity') renderActivity();
  if (view === 'favorites') renderFavorites();
  // v0.25.2: stat-selected highlight + filter indicator are scoped to
  // the Table view. Switching to Dashboard / Activity / Favorites
  // should clear those highlights regardless of currentFilter.
  applyStatSelectedState();
}

/* ---------- v0.15.0 Favorites view ---------- */

// Cross-reference: for a favorite, find tracked products that share its UPC
// and aggregate "last used" + "times used." UPC is the strongest match
// signal — name fuzzy-matching is too noisy. If the favorite has no UPC,
// returns zeros (still renders the card, just without usage stats).
function favoriteStats(fav) {
  const upc = (fav.upc || '').trim();
  if (!upc) return { timesUsed: 0, lastUsed: null };
  const usages = products.filter(p =>
    !isFavorite(p) &&
    (p.upc || '').trim() === upc &&
    !!p.startDate
  );
  if (usages.length === 0) return { timesUsed: 0, lastUsed: null };
  let lastUsed = null;
  for (const p of usages) {
    // "Last used" = most recent endDate (if finished) or startDate (if active).
    const candidate = p.endDate || p.startDate;
    if (candidate && (!lastUsed || candidate > lastUsed)) lastUsed = candidate;
  }
  return { timesUsed: usages.length, lastUsed };
}

function renderFavorites() {
  const grid = document.getElementById('favorites-grid');
  const empty = document.getElementById('favorites-empty');
  const count = document.getElementById('favorites-count');
  if (!grid || !empty || !count) return;
  const favs = products.filter(isFavorite);
  // Sort: highest rating first, then most recently created.
  favs.sort((a, b) => {
    const ra = Number(a.favoriteRating) || 0;
    const rb = Number(b.favoriteRating) || 0;
    if (ra !== rb) return rb - ra;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
  count.textContent = favs.length === 0 ? '' : `${favs.length} ${favs.length === 1 ? 'item' : 'items'}`;
  if (favs.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  grid.innerHTML = favs.map(f => {
    const stats = favoriteStats(f);
    const rating = Number(f.favoriteRating) || 0;
    const ratingDisplay = rating > 0
      ? `<span class="fav-rating" title="Rating: ${rating} of 5">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span>`
      : '';
    const usageLine = stats.timesUsed > 0
      ? `<span class="fav-usage">Last used ${formatDate(stats.lastUsed)} &middot; tracked ${stats.timesUsed} time${stats.timesUsed === 1 ? '' : 's'}</span>`
      : (f.upc ? '<span class="fav-usage fav-usage-none">Not yet tracked</span>' : '<span class="fav-usage fav-usage-none">No UPC for cross-reference</span>');
    const why = f.favoriteWhy ? `<p class="fav-why">${escapeHtml(f.favoriteWhy)}</p>` : '';
    const thumb = f.imageUrl
      ? `<img class="fav-thumb" src="${escapeHtml(f.imageUrl)}" alt="" loading="lazy" onerror="this.outerHTML='<div class=fav-thumb-fallback></div>'">`
      : '<div class="fav-thumb-fallback"></div>';
    const typeStyle = f.productType ? `style="background:${colorForType(f.productType)};color:#fff"` : '';
    return `<article class="fav-card" data-id="${f.id}">
      ${thumb}
      <div class="fav-body">
        <header class="fav-head">
          ${f.productType ? `<span class="fav-type" ${typeStyle}>${escapeHtml(f.productType)}</span>` : ''}
          ${ratingDisplay}
        </header>
        <h3 class="fav-name">${escapeHtml(f.productName) || '(unnamed)'}</h3>
        ${why}
        ${usageLine}
        <div class="fav-actions">
          <button type="button" class="fav-edit-btn" data-id="${f.id}" title="Edit favorite">Edit</button>
          <button type="button" class="fav-promote-btn" data-id="${f.id}" title="Start tracking a new instance of this product">Track new</button>
          <button type="button" class="fav-delete-btn" data-id="${f.id}" title="Remove from favorites">Remove</button>
        </div>
      </div>
    </article>`;
  }).join('');
}

// v0.7.17 — render the activity log entries. Pulls from localStorage (newest
// first), slices to the user's chosen page size, and renders. Re-runs on
// view switch and after every logActivity write.
function renderActivity() {
  const list = document.getElementById('activity-list');
  const empty = document.getElementById('activity-empty');
  const sel = document.getElementById('activity-pagesize');
  if (!list || !empty || !sel) return;
  // Sync select to persisted size
  sel.value = String(activityPageSize);

  // v0.13.1: distinguish "cache not yet loaded" from "no entries yet". The
  // first happens before initActivityForSession resolves; the second after.
  if (!activityLoaded && currentUser) {
    list.innerHTML = '<p class="loading-state">Loading activity…</p>';
    empty.hidden = true;
    return;
  }

  const all = loadActivity();
  if (all.length === 0) {
    list.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  const visible = all.slice(0, activityPageSize);
  const shownText = visible.length < all.length
    ? `Showing ${visible.length} of ${all.length} entries`
    : `${all.length} ${all.length === 1 ? 'entry' : 'entries'}`;

  const rows = visible.map(e => {
    const date = new Date(e.ts);
    const when = isNaN(date)
      ? ''
      : date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const actionClass = `activity-action activity-action-${e.action}`;
    const actionLabel = e.action.charAt(0).toUpperCase() + e.action.slice(1);
    const stillExists = !!products.find(p => p.id === e.productId);
    const nameMarkup = stillExists
      ? `<button type="button" class="activity-name-link" data-id="${e.productId}" title="Open this product">${escapeHtml(e.productName)}</button>`
      : `<span class="activity-name-gone">${escapeHtml(e.productName)}</span>`;
    return `<div class="activity-row">
      <span class="activity-when">${escapeHtml(when)}</span>
      <span class="${actionClass}">${actionLabel}</span>
      <span class="activity-product">${nameMarkup}${e.productType ? ` <span class="activity-type">· ${escapeHtml(e.productType)}</span>` : ''}</span>
    </div>`;
  }).join('');

  list.innerHTML = `<div class="activity-summary">${shownText}</div>${rows}`;
}

/* ---------- select population ---------- */

function populateTypeSelect(el, currentValue) {
  const all = allProductTypes();
  el.innerHTML = '';
  el.append(new Option('— Select —', ''));
  for (const v of all) el.append(new Option(v, v));
  if (currentValue && !all.includes(currentValue)) {
    el.append(new Option(currentValue, currentValue));
  }
  el.append(new Option('+ Add new type…', ADD_NEW));
  el.value = currentValue ?? '';
}

function populateRecentSelect(el, values, currentValue, labelFn) {
  el.innerHTML = '';
  el.append(new Option('— None —', ''));
  for (const v of values) el.append(new Option(labelFn ? labelFn(v) : v, v));
  if (currentValue && !values.includes(currentValue)) {
    el.append(new Option(labelFn ? labelFn(currentValue) : currentValue, currentValue));
  }
  el.append(new Option('+ Add new…', ADD_NEW));
  el.value = currentValue ?? '';
}

function populateBundleSelect(el) {
  el.innerHTML = '';
  el.append(new Option('— New product (not continuing a bundle) —', ''));
  for (const b of bundlesList()) {
    // v0.7.14: how many siblings already exist? Use bundleId when available
    // (post-migration); fall back to name+date+size match for legacy rows.
    const filled = b.bundleId
      ? bundleSiblings(b.bundleId).length
      : products.filter(p =>
          !isFavorite(p) &&
          p.bundleStatus &&
          p.productName === b.productName &&
          p.purchaseDate === b.purchaseDate &&
          String(p.bundleSize) === String(b.bundleSize)
        ).length;
    const total = Number(b.bundleSize) || 0;
    const isFull = total > 0 && filled >= total;
    const fillStr = total > 0 ? ` — ${filled}/${total}${isFull ? ' (full)' : ''}` : '';
    const label = `${b.productName} — ${formatDate(b.purchaseDate)} (× ${b.bundleSize})${fillStr}`;
    const opt = new Option(label, b.id);
    if (isFull) opt.disabled = true;
    el.append(opt);
  }
}

async function handleAddNew(selectEl, kind) {
  let value = prompt(`Add new ${kind}:`);
  if (value == null || !(value = value.trim())) {
    selectEl.value = '';
    return;
  }
  if (kind === 'card' && !/^\d{4}$/.test(value)) {
    toast('Card must be exactly 4 digits');
    selectEl.value = '';
    return;
  }
  if (kind === 'product type') {
    const list = [...customTypesCache];
    if (!SEED_PRODUCT_TYPES.includes(value) && !list.includes(value)) {
      list.push(value);
      await saveCustomTypes(list);
      customTypesCache = list; // optimistic — snapshot will confirm
    }
    populateTypeSelect(selectEl, value);
    return;
  }
  const addNewOpt = [...selectEl.options].find(o => o.value === ADD_NEW);
  if (![...selectEl.options].some(o => o.value === value)) {
    const label = kind === 'card' ? `•••• ${value}` : value;
    selectEl.insertBefore(new Option(label, value), addNewOpt);
  }
  selectEl.value = value;
}

/* ---------- dialog / form ---------- */

const dialog = () => document.getElementById('product-dialog');
const form = () => document.getElementById('product-form');

function setBundleSizeVisibility() {
  const f = form();
  const bundled = f.elements.bundleStatus.checked;
  document.getElementById('bundle-size-wrap').hidden = !bundled;
  f.elements.bundleSize.required = bundled;
  if (!bundled) {
    f.elements.bundleSize.value = '';
    if (f.elements.bundlePosition) f.elements.bundlePosition.value = '';
    if (f.elements.bundleCreateAll) f.elements.bundleCreateAll.checked = false;
  }
  // v0.29.0: bundle-position-wrap + bundle-all-wrap visibility (and the
  // bundlePosition required flag) are owned by syncBundleAllOption, since they
  // depend on the bundle size and the create-all toggle, not just bundleStatus.
  syncBundleAllOption();
  updateBundlePositionMax();
  // v0.17.4: keep the cost label + per-item hint in sync with bundle state.
  syncBundleCostUI();
}

// v0.29.0: manage the "create all N at once" option. The checkbox is offered
// only for a NEW add of a bundle with size >= 2 (bulk-creating siblings while
// editing an existing row would be confusing). While it's on, the manual
// "which number" field hides — positions are auto-assigned 1..N on save.
function syncBundleAllOption() {
  const f = form();
  if (!f) return;
  const allWrap = document.getElementById('bundle-all-wrap');
  const posWrap = document.getElementById('bundle-position-wrap');
  const label = document.getElementById('bundle-all-label');
  const bundled = !!f.elements.bundleStatus?.checked;
  const size = Number(f.elements.bundleSize?.value);
  const canCreateAll = bundled && !editingId && isFinite(size) && size >= 2;

  if (allWrap) allWrap.hidden = !canCreateAll;
  // If the option isn't available, make sure it isn't left checked from before.
  if (!canCreateAll && f.elements.bundleCreateAll) f.elements.bundleCreateAll.checked = false;
  const createAll = canCreateAll && !!f.elements.bundleCreateAll?.checked;

  if (posWrap) posWrap.hidden = !bundled || createAll;
  if (f.elements.bundlePosition) f.elements.bundlePosition.required = bundled && !createAll;

  if (label) {
    label.textContent = canCreateAll
      ? `Create all ${size} at once — auto-numbered 1 of ${size} … ${size} of ${size}`
      : 'Create all items in this bundle at once';
  }
}

// v0.17.4: bundle-aware cost UI. The schema treats `cost` as the FULL
// bundle price (allocatedCost = cost / bundleSize), but the field label
// "Cost (pre-tax)" doesn't communicate that. When bundleStatus is on, this
// rebrands the label to "Bundle total cost (pre-tax)" and shows a live
// per-item derivation under the input so the user can confirm in real time
// that the system is interpreting their entry the way they expect.
//
// Called on dialog open, on every bundleStatus / bundleSize / cost change.
// No-op when the elements aren't in the DOM (e.g. shared with mobile-card
// flows that don't carry the dialog).
function syncBundleCostUI() {
  const f = form();
  if (!f) return;
  const labelEl = document.getElementById('cost-label');
  const hintEl = document.getElementById('cost-bundle-hint');
  if (!labelEl || !hintEl) return;

  const bundled = f.elements.bundleStatus?.checked;
  if (!bundled) {
    labelEl.innerHTML = 'Cost (pre-tax) <em>*</em>';
    hintEl.hidden = true;
    hintEl.textContent = '';
    return;
  }

  labelEl.innerHTML = 'Bundle total cost (pre-tax) <em>*</em>';
  const size = Number(f.elements.bundleSize?.value);
  const cost = Number(f.elements.cost?.value);
  if (!isFinite(size) || size <= 0) {
    hintEl.textContent = 'Set the bundle size first to see the per-item breakdown.';
  } else if (!isFinite(cost) || cost <= 0) {
    hintEl.textContent = `Enter the price for the entire bundle of ${size}. We'll auto-divide it for the per-item cost.`;
  } else {
    const perItem = money(cost / size);
    hintEl.textContent = `Enter the price for the entire bundle of ${size}. Per-item cost: ${perItem} each.`;
  }
  hintEl.hidden = false;
}

function updateBundlePositionMax() {
  const f = form();
  const pos = f.elements.bundlePosition;
  if (!pos) return;
  const size = Number(f.elements.bundleSize.value);
  if (isFinite(size) && size > 0) {
    pos.max = String(size);
    if (Number(pos.value) > size) pos.value = '';
  } else {
    pos.removeAttribute('max');
  }
}

function populateFormSelects(current = {}) {
  const f = form();
  populateTypeSelect(f.elements.productType, current.productType || '');
  // v0.19.0: merge the seed-store list with any stores the user has
  // already used in past products. Dedupe + sort so the dropdown is
  // consistent regardless of order they were encountered.
  const mergedStores = Array.from(new Set([
    ...SEED_STORES,
    ...uniqueValues('store'),
  ])).sort((a, b) => a.localeCompare(b));
  populateRecentSelect(f.elements.store, mergedStores, current.store || '');
  populateRecentSelect(f.elements.buyer, uniqueValues('buyer'), current.buyer || '');
  populateRecentSelect(f.elements.cardLast4, uniqueValues('cardLast4'),
    current.cardLast4 || '', v => `•••• ${v}`);
}

// v0.15.0: which mode is the product dialog currently in. Drives field
// visibility (data-tracked-only vs data-favorite-only) and validation
// branching in handleSubmit. Cleared in closeDialog.
let dialogMode = 'tracked'; // 'tracked' | 'favorite'

// v0.15.1: keep the dialog's product-image preview in sync with whatever
// imageUrl is in the form. Called after UPC lookup auto-fill, after
// openEditDialog populates fields, and after openDuplicateDialog/Track-new.
function syncDialogImagePreview() {
  const wrap = document.getElementById('upc-image-preview');
  const img = document.getElementById('upc-image-preview-img');
  const logoImg = document.getElementById('upc-brand-logo');
  if (!wrap || !img) return;
  const f = form();
  const url = (f.elements.imageUrl?.value || '').trim();
  const brand = (f.elements.brand?.value || '').trim();
  // v0.15.2: brand logo (left) + product image (right) — both shown when set.
  if (logoImg) {
    if (brand) {
      logoImg.src = brandLogoUrl(brand);
      logoImg.alt = `${brand} logo`;
      logoImg.hidden = false;
      logoImg.onerror = () => { logoImg.hidden = true; };
    } else {
      logoImg.hidden = true;
      logoImg.src = '';
    }
  }
  if (url && /^https:/i.test(url)) {
    img.src = url;
    img.hidden = false;
    img.onerror = () => { img.hidden = true; if (!brand) wrap.hidden = true; };
  } else {
    img.src = '';
    img.hidden = true;
  }
  // Show wrapper if either icon is showing; hide if neither
  wrap.hidden = !brand && !(url && /^https:/i.test(url));
}

function applyDialogMode(mode) {
  dialogMode = mode;
  const dlg = dialog();
  dlg.classList.toggle('is-favorite-mode', mode === 'favorite');
  // Required-attribute juggling: HTML `required` on a hidden input still
  // blocks form submit. So when we hide tracked-only inputs, also clear
  // their required flag — and remember the original so we can restore it
  // when switching back.
  for (const el of dlg.querySelectorAll('[data-tracked-only] input, [data-tracked-only] select')) {
    if (mode === 'favorite') {
      if (el.required) el.dataset.wasRequired = '1';
      el.required = false;
    } else {
      if (el.dataset.wasRequired === '1') el.required = true;
      delete el.dataset.wasRequired;
    }
  }
  syncSaveDraftVisibility(); // v0.35.0 - drafts are an Add-mode affordance only
}

function openAddDialog() {
  editingId = null;
  // v0.35.0: every route into this dialog detaches it from any draft first,
  // and only resumeDraft re-attaches one, immediately after opening. Otherwise
  // a draft resumed and then abandoned with Escape (which never runs
  // closeDialog) would still be attached, and the next product saved would
  // delete it. Done on open rather than on close because the <dialog> close
  // event is queued, so clearing there races with the next open.
  resumingDraftId = null;
  applyDialogMode('tracked');
  document.getElementById('dialog-title').textContent = 'Add product';
  const f = form();
  f.reset();
  populateFormSelects();
  populateBundleSelect(document.getElementById('continue-bundle'));
  document.getElementById('continue-bundle-wrap').hidden = false;
  // v0.15.1: use local-date helper, not UTC. UTC was off-by-one for users
  // in negative-offset timezones late in the evening.
  f.elements.purchaseDate.value = todayLocalISODate();
  setBundleSizeVisibility();
  setUpcStatus('');
  syncAmazonCheckLink(''); // v0.9.0 — hide the Amazon link until UPC is entered
  syncAsinField(); // v0.28.0 — hidden on fresh Add (no store yet)
  syncDialogImagePreview(); // v0.15.1 — hide preview on fresh Add
  dialog().showModal();
  // v0.7.23: autofocus the UPC field on Add. The dialog opens for the
  // primary path (scan or paste a UPC), so the user shouldn't need an extra
  // tap to start typing. requestAnimationFrame because <dialog> needs a
  // tick to settle before focus() takes effect on iOS Safari.
  requestAnimationFrame(() => {
    const upc = f.elements.upc;
    if (upc) try { upc.focus(); } catch {}
  });
}

function openEditDialog(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  resumingDraftId = null; // v0.35.0 - see openAddDialog
  document.getElementById('dialog-title').textContent = 'Edit product';
  const f = form();
  f.reset();
  populateFormSelects(p);
  document.getElementById('continue-bundle-wrap').hidden = true;
  for (const key of FIELDS) {
    if (key === 'id') continue;
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!p[key];
    else el.value = p[key] ?? '';
  }
  setBundleSizeVisibility();
  setUpcStatus('');
  syncAmazonCheckLink(p.upc); // v0.9.0 — show Amazon link if existing UPC is set
  syncAsinField(); // v0.28.0 — reveal ASIN field if store is Amazon or an ASIN exists
  syncDialogImagePreview(); // v0.15.1 — show existing image
  // v0.35.0: Edit reaches the dialog without applyDialogMode, so the Save
  // draft button has to be hidden here by hand.
  syncSaveDraftVisibility();
  dialog().showModal();
}

function closeDialog() {
  dialog().close();
  editingId = null;
  pendingDuplicateSourceId = null; // v0.7.17 — clear duplicate flag on cancel
  // v0.35.0: forget which draft this was, but do NOT delete it. Closing the
  // dialog without saving is exactly the case the draft exists for.
  resumingDraftId = null;
  applyDialogMode('tracked'); // v0.15.0 — reset to tracked default
}

// v0.15.0: open the dialog in favorite-add mode. Same form, different
// field visibility + validation. Hidden `favorite` input set to "true"
// so handleSubmit knows to skip date/cost/bundle validation.
function openAddFavoriteDialog() {
  editingId = null;
  resumingDraftId = null; // v0.35.0 - see openAddDialog
  applyDialogMode('favorite');
  document.getElementById('dialog-title').textContent = 'Add favorite';
  const f = form();
  f.reset();
  populateFormSelects();
  document.getElementById('continue-bundle-wrap').hidden = true;
  f.elements.favorite.value = 'true';
  syncRatingDisplay(0);
  setUpcStatus('');
  syncAmazonCheckLink('');
  dialog().showModal();
  requestAnimationFrame(() => {
    const upc = f.elements.upc;
    if (upc) try { upc.focus(); } catch {}
  });
}

// Edit an existing favorite. Reuses the populate-from-product loop the
// regular Edit dialog uses; the dialog mode flag handles the rest.
function openEditFavoriteDialog(id) {
  const p = products.find(x => x.id === id);
  if (!p || !isFavorite(p)) return;
  editingId = id;
  resumingDraftId = null; // v0.35.0 - see openAddDialog
  applyDialogMode('favorite');
  document.getElementById('dialog-title').textContent = 'Edit favorite';
  const f = form();
  f.reset();
  populateFormSelects(p);
  document.getElementById('continue-bundle-wrap').hidden = true;
  for (const key of FIELDS) {
    if (key === 'id') continue;
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!p[key];
    else el.value = p[key] ?? '';
  }
  syncRatingDisplay(Number(p.favoriteRating) || 0);
  setUpcStatus('');
  syncAmazonCheckLink(p.upc);
  dialog().showModal();
}

// "Track new" — user wants to start tracking a new instance of a product
// they had favorited. Opens the standard Add dialog pre-filled with the
// favorite's catalog data (type/name/UPC/image). The favorite stays in
// the catalog; this just creates a separate tracked product.
function trackFromFavorite(id) {
  const fav = products.find(x => x.id === id);
  if (!fav || !isFavorite(fav)) return;
  openAddDialog();
  const f = form();
  // Carry over the catalog data; leave dates/cost/bundle blank for the user.
  const carry = ['productType', 'productName', 'size', 'unit', 'upc', 'imageUrl'];
  for (const key of carry) {
    const el = f.elements[key];
    if (el && fav[key] != null) el.value = fav[key];
  }
  document.getElementById('dialog-title').textContent = 'Track new (from favorite)';
  syncAmazonCheckLink(fav.upc || '');
  toast('Pre-filled from favorite — set start date and save');
}

function syncRatingDisplay(value) {
  const v = Number(value) || 0;
  const f = form();
  if (f.elements.favoriteRating) f.elements.favoriteRating.value = v > 0 ? String(v) : '';
  for (const star of document.querySelectorAll('#rating-input .rating-star')) {
    const sv = Number(star.dataset.value);
    star.classList.toggle('is-active', sv <= v && v > 0);
  }
}

function confirmDeleteFavorite(id) {
  const p = products.find(x => x.id === id);
  if (!p || !isFavorite(p)) return;
  if (!confirm(`Remove "${p.productName}" from favorites? Tracked instances of this product (if any) are NOT affected.`)) return;
  deleteProduct(id).then(() => {
    toast('Favorite removed');
    logActivity('delete', p);
  }).catch(() => {});
}

function handleContinueBundle(e) {
  const id = e.target.value;
  if (!id) return;
  const source = products.find(p => p.id === id);
  if (!source) return;
  const f = form();
  populateFormSelects(source);
  // v0.36.0: reminderDays comes along too. The next unit of a pack is the same
  // product, and dropping the number would put it back to never warning.
  const prefill = ['productName', 'size', 'unit', 'cost', 'costWithTax',
    'purchaseDate', 'upc', 'bundleSize', 'reminderDays'];
  for (const key of prefill) {
    const el = f.elements[key];
    if (el) el.value = source[key] ?? '';
  }
  f.elements.bundleStatus.checked = true;
  // v0.7.13: copy the source's bundleId so this new row joins the same bundle.
  // If the source somehow lacks a bundleId (pre-migration row that hasn't been
  // migrated yet), generate a fresh one — and assign it to the source too on
  // its next save. handleSubmit also defends against missing bundleId.
  if (f.elements.bundleId) {
    f.elements.bundleId.value = source.bundleId || newBundleId();
  }
  // v0.7.5: do NOT autofill startDate. Pre-v0.7.3 we filled today's date here,
  // which fought the inventory concept introduced in v0.7.3 — users who left a
  // bundle row blank to mark it as inventory got today's date written over it
  // every time. Leave both date fields blank; user fills startDate when (and if)
  // they actually start using the item.
  f.elements.startDate.value = '';
  f.elements.endDate.value = '';
  setBundleSizeVisibility();
  toast('Bundle details filled — leave start date blank to record as inventory');
}

// Duplicate: copy a product's metadata into a fresh Add dialog, leaving dates
// blank so the new row reads as inventory until the user explicitly sets a
// startDate. Bundle membership is preserved (status + size) but the new row
// gets a clean position field — siblings within a bundle should have unique
// positions, so the user picks the next number.
function openDuplicateDialog(id) {
  const source = products.find(p => p.id === id);
  if (!source) return;
  openAddDialog();
  pendingDuplicateSourceId = id; // v0.7.17 — flagged for activity log
  const f = form();
  // Fields that should carry over from source. Excludes: id (new one assigned
  // on save), startDate/endDate (always blank — duplicate = new physical item),
  // bundlePosition (must be unique per bundle), notes (usually item-specific).
  const carryOver = [
    'productType', 'productName', 'size', 'unit',
    'cost', 'costWithTax',
    'bundleStatus', 'bundleSize',
    'store', 'buyer', 'cardLast4',
    'upc', 'asin', // v0.28.0: same physical product → same Amazon ASIN
    // v0.36.0: re-buying the same thing keeps the interval. Without this the
    // user would have to retype it on every purchase and the override would
    // quietly lapse back to the learned mean that could not predict it.
    'reminderDays'
  ];
  populateFormSelects(source);
  for (const key of carryOver) {
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!source[key];
    else el.value = source[key] ?? '';
  }
  // v0.15.3: Duplicate now starts a NEW bundle, not a sibling of the source.
  // Reverted v0.7.13 behavior — turned out it was wrong: the user reported
  // hitting "Position X is already taken" when adding a SECOND physical
  // 2-pack of the same product, because Duplicate kept reusing the source's
  // bundleId. If you actually want a sibling (continuing the same physical
  // bundle), the dialog has a dedicated **Continue existing bundle** picker.
  // Duplicate should mean "similar product, separate physical bundle."
  if (f.elements.bundleId) f.elements.bundleId.value = '';
  // Today's purchaseDate is a sensible default for "I just bought another";
  // user can correct it if they're back-filling history. v0.15.1: local date.
  f.elements.purchaseDate.value = todayLocalISODate();
  setBundleSizeVisibility();
  syncAsinField(); // v0.28.0 — reveal ASIN field if the carried-over store is Amazon
  document.getElementById('dialog-title').textContent = 'Duplicate product';
  toast('Duplicated — set start date when you begin using it');
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!currentUser) { toast('Please sign in first'); return; }
  const f = form();
  const data = {};
  for (const key of FIELDS) {
    if (key === 'id') continue;
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') data[key] = el.checked;
    else data[key] = (el.value ?? '').toString().trim();
  }

  // v0.15.0: favorite-mode shortcut. The hidden `favorite` input is "true"
  // when openAddFavoriteDialog set the dialog up. Validation skips
  // dates/cost/bundle since those don't apply to a catalog entry.
  const isFavoriteSubmit = data.favorite === 'true' || data.favorite === true;
  if (isFavoriteSubmit) {
    data.favorite = true;
    if (!data.productType || data.productType === ADD_NEW) {
      toast('Product type is required'); return;
    }
    if (!data.productName) { toast('Product name is required'); return; }
    // Clear all tracked-only fields so they don't bleed into the favorite doc.
    data.startDate = ''; data.endDate = '';
    data.cost = ''; data.costWithTax = '';
    data.bundleStatus = false; data.bundleSize = ''; data.bundlePosition = ''; data.bundleId = '';
    data.store = ''; data.buyer = ''; data.cardLast4 = '';
    data.purchaseDate = '';
    data.asin = ''; // v0.28.0 — ASIN is a tracked-purchase field, not for catalog favorites
    data.reminderDays = ''; // v0.36.0 — a favorite has no lifespan to expect
    // Continue to id assignment + save below (reuses the same path).
    const id = editingId || newId();
    if (!editingId) data.createdAt = new Date().toISOString();
    else {
      const existing = products.find(p => p.id === editingId);
      data.createdAt = existing?.createdAt || new Date().toISOString();
    }
    const saveBtn = document.getElementById('dialog-save');
    saveBtn.disabled = true;
    try {
      const product = { id, ...data };
      await saveProduct(product);
      toast(editingId ? 'Favorite updated' : 'Added to favorites');
      logActivity(editingId ? 'edit' : 'add', product);
      closeDialog();
      // If we're already on the Favorites view, refresh it now.
      if (currentView === 'favorites') renderFavorites();
    } catch {} finally { saveBtn.disabled = false; }
    return;
  }

  // Tracked-mode validation continues below — favorite flag explicitly false.
  data.favorite = false;

  if (!data.productType || data.productType === ADD_NEW) {
    toast('Product type is required'); return;
  }
  if (data.store === ADD_NEW) data.store = '';
  if (data.buyer === ADD_NEW) data.buyer = '';
  if (data.cardLast4 === ADD_NEW) data.cardLast4 = '';

  // v0.28.0: normalize the Amazon ASIN — extract it from a pasted Amazon URL,
  // or keep a bare 10-char id. If the input isn't a recognizable ASIN/URL, drop
  // it rather than store garbage, and warn so it isn't a silent loss.
  if (data.asin) {
    const cleanAsin = normalizeAsin(data.asin);
    if (!cleanAsin) toast('That didn\'t look like an Amazon ASIN or URL — leaving it blank');
    data.asin = cleanAsin;
  }

  if (!data.productName) { toast('Product name is required'); return; }
  if (!data.upc) { toast('UPC is required'); return; }
  // v0.15.1: explicit JS validation for size / unit / cost (form is novalidate
  // so HTML5 required attributes don't fire). Previously these silently failed
  // on mobile when the native validation tooltip wasn't visible.
  if (!data.size || !isFinite(Number(data.size)) || Number(data.size) <= 0) {
    toast('Size is required (a positive number)'); return;
  }
  if (!data.unit) { toast('Unit is required'); return; }
  if (!data.cost || !isFinite(Number(data.cost)) || Number(data.cost) < 0) {
    toast('Cost is required'); return;
  }
  if (data.endDate && data.startDate && data.endDate < data.startDate) {
    toast('End date cannot be before start date'); return;
  }
  if (data.bundleStatus) {
    const bs = Number(data.bundleSize);
    if (!isFinite(bs) || bs <= 0) {
      toast('Enter how many were in the bundle');
      return;
    }
    // v0.29.0: bulk create-all path. When the user checked "Create all N at
    // once" (offered only for a new add with size >= 2), create one product per
    // unit — same details, shared bundleId, auto-numbered 1..N. Position 1 keeps
    // the form's start/end dates (the one you're using now); positions 2..N are
    // created as inventory backups (blank dates), the natural state for a
    // just-bought multipack — and it pairs with the reorder-reminder on-hand
    // counting so you're only nudged once you're down to your last unit.
    const bulkCreateAll = !editingId && !!f.elements.bundleCreateAll?.checked;
    if (bulkCreateAll) {
      if (bs < 2 || Math.floor(bs) !== bs) {
        toast('Bundle size must be a whole number of 2 or more to create a set');
        return;
      }
      const bundleId = newBundleId();
      const saveBtn = document.getElementById('dialog-save');
      saveBtn.disabled = true;
      try {
        const created = [];
        for (let i = 1; i <= bs; i++) {
          const member = { ...data, bundleId, bundlePosition: i };
          if (i !== 1) { member.startDate = ''; member.endDate = ''; }
          member.createdAt = new Date().toISOString();
          const prod = { id: newId(), ...member };
          await saveProduct(prod);
          created.push(prod);
        }
        created.forEach(p => logActivity('add', p));
        toast(`Added ${bs} bundle items — 1 of ${bs} … ${bs} of ${bs}`);
        discardResumedDraft(); // v0.35.0 — the product it was holding now exists
        closeDialog();
      } catch {
        toast('Something went wrong creating the bundle');
      } finally {
        saveBtn.disabled = false;
      }
      return;
    }
    const bp = Number(data.bundlePosition);
    if (!isFinite(bp) || bp <= 0 || bp > bs || Math.floor(bp) !== bp) {
      toast(`Enter which number of the bundle this is (1 to ${bs})`);
      return;
    }
    // v0.7.13: ensure bundleId is set. The hidden input carries it through
    // for Continue/Duplicate/Edit; brand-new bundles get a fresh one here.
    if (!data.bundleId) data.bundleId = newBundleId();
    // v0.7.14: position uniqueness — no two siblings can claim the same
    // bundlePosition. Editing the current row to its existing position is
    // fine (the row IS itself, so it shouldn't conflict with itself). Only
    // run this check when bundleId is real (post-migration / new bundles).
    if (data.bundleId) {
      const conflict = products.find(p =>
        p.bundleId === data.bundleId &&
        p.id !== editingId &&
        Number(p.bundlePosition) === bp
      );
      if (conflict) {
        // Suggest the next available position.
        const taken = new Set(
          products
            .filter(p => p.bundleId === data.bundleId && p.id !== editingId)
            .map(p => Number(p.bundlePosition))
            .filter(n => isFinite(n) && n > 0)
        );
        let suggest = null;
        for (let i = 1; i <= bs; i++) {
          if (!taken.has(i)) { suggest = i; break; }
        }
        const suggestText = suggest != null
          ? ` Try position ${suggest} — that slot is open.`
          : ` All positions in this bundle are filled.`;
        toast(`Position ${bp} is already taken by "${conflict.productName}".${suggestText}`);
        return;
      }
    }
  } else {
    data.bundleSize = '';
    data.bundlePosition = '';
    data.bundleId = '';
  }

  const id = editingId || newId();

  // v0.7.17: createdAt — assign on first add, preserve on edit. Stored on the
  // Firestore product so timestamps are durable and synced across devices.
  if (!editingId) {
    data.createdAt = new Date().toISOString();
  } else {
    const existing = products.find(p => p.id === editingId);
    data.createdAt = existing?.createdAt || data.createdAt || new Date().toISOString();
  }

  const saveBtn = document.getElementById('dialog-save');
  saveBtn.disabled = true;
  try {
    const product = { id, ...data };
    await saveProduct(product);
    toast(editingId ? 'Product updated' : 'Product added');
    // v0.7.17: log to activity feed AFTER successful save. Differentiate
    // duplicate from plain add using the pendingDuplicateSourceId flag.
    let action = editingId ? 'edit' : 'add';
    if (!editingId && pendingDuplicateSourceId) action = 'duplicate';
    logActivity(action, product);
    pendingDuplicateSourceId = null;
    discardResumedDraft(); // v0.35.0 — the product it was holding now exists
    closeDialog();
  } catch {
    // toast already shown by saveProduct
  } finally {
    saveBtn.disabled = false;
  }
}

/* ---------- delete confirm ---------- */

function confirmDelete(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  document.getElementById('confirm-message').textContent =
    `Delete "${p.productName}"? This cannot be undone.`;
  const cd = document.getElementById('confirm-dialog');
  cd.showModal();
  const yes = document.getElementById('confirm-yes');
  const no = document.getElementById('confirm-no');
  const cleanup = () => { yes.onclick = null; no.onclick = null; };
  yes.onclick = async () => {
    yes.disabled = true;
    try {
      await deleteProduct(id);
      toast('Product deleted');
      // v0.7.17: log delete to activity feed.
      logActivity('delete', p);
    } catch {}
    finally { yes.disabled = false; }
    cd.close(); cleanup();
  };
  no.onclick = () => { cd.close(); cleanup(); };
}

/* ---------- v0.35.0 drafts ---------- */

/* The Add dialog demands a product type, name, size, unit, cost and UPC before
 * it will save anything. If you are interrupted halfway, or the price is still
 * unknown, there was no way to keep the typing. A draft keeps the form as it
 * stands, runs none of those checks, and lives in its own subcollection until
 * you come back and finish it.
 */

// Which draft the Add dialog was opened from, so a successful product save can
// clear it. Null whenever the dialog was not opened from a draft.
let resumingDraftId = null;

// Fields the Add dialog fills in for you (purchaseDate defaults to today), so
// an untouched form must not count as worth saving on their strength alone.
const DRAFT_AUTOFILLED_FIELDS = ['purchaseDate'];

// How many field names the picker lists before summarising the rest.
const DRAFT_SUMMARY_MAX = 4;

// Read the form into an object holding only the fields that carry a value.
// Driven by FIELDS, so a field added to the product schema becomes draftable
// with no change here.
function readDraftFieldsFromForm() {
  const f = form();
  const out = {};
  for (const key of FIELDS) {
    // `id` is assigned by the draft itself; `createdAt` belongs to the product
    // the draft eventually becomes, and has no input to read.
    if (key === 'id' || key === 'createdAt') continue;
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') {
      if (el.checked) out[key] = true;
    } else {
      const v = (el.value ?? '').toString().trim();
      // ADD_NEW is the "+ Add new..." sentinel, not a value anyone typed.
      if (v && v !== ADD_NEW) out[key] = v;
    }
  }
  return out;
}

function draftHasAnything(fields) {
  return Object.keys(fields).some(k => !DRAFT_AUTOFILLED_FIELDS.includes(k));
}

// Save draft only makes sense for a product being added. An existing product
// already has somewhere to keep partial work (itself), and a favorite needs
// only a type and a name, so there is nothing to be partway through.
function syncSaveDraftVisibility() {
  const btn = document.getElementById('dialog-save-draft');
  if (!btn) return;
  btn.hidden = !!editingId || dialogMode === 'favorite';
}

function renderDraftsButton() {
  const btn = document.getElementById('btn-drafts');
  if (!btn) return;
  btn.hidden = drafts.length === 0;
  btn.textContent = `Drafts (${drafts.length})`;
}

async function saveDraftFromForm() {
  if (!currentUser && !isDemoMode) { toast('Please sign in first'); return; }
  const fields = readDraftFieldsFromForm();
  // The only guard on a draft: there has to be something in it. Everything
  // else the Add form insists on is exactly what a draft is allowed to skip.
  if (!draftHasAnything(fields)) {
    toast('Nothing to save yet. Fill in at least one field.');
    return;
  }
  const btn = document.getElementById('dialog-save-draft');
  btn.disabled = true;
  const now = new Date().toISOString();
  const existing = resumingDraftId ? drafts.find(d => d.id === resumingDraftId) : null;
  const draft = {
    id: existing?.id || newId(),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    ...fields,
  };
  try {
    await persistDraft(draft);
    closeDialog();
    toast(isDemoMode
      ? 'Draft saved for this session only (demo mode)'
      : 'Draft saved. Reopen it from Drafts in the toolbar.');
  } catch {
    // persistDraft already said why. Leave the dialog open so the typing that
    // failed to save is still on screen.
  } finally {
    btn.disabled = false;
  }
}

// Field names come from the form's own labels rather than a second hardcoded
// map, so a renamed or newly added field reads correctly in the picker without
// having to be listed in two places. Hidden inputs have no label, so fall back
// to splitting the camelCase key.
function draftFieldLabel(key) {
  const el = form()?.elements?.[key];
  const label = el?.closest?.('label.field');
  const span = label?.querySelector(':scope > span');
  // Labels carry a required marker (`<em>*</em>`) inside the span; a draft has
  // no required fields, so the asterisk would only be confusing here.
  const text = (span?.textContent || '').replace(/\s*\*\s*$/, '').trim();
  if (text) return text;
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
}

function draftFilledSummary(d) {
  const labels = FIELDS
    .filter(k => k !== 'id' && k !== 'createdAt'
      && k !== 'productName' // already the row's heading
      && Object.prototype.hasOwnProperty.call(d, k))
    .map(draftFieldLabel);
  if (labels.length === 0) return '';
  // "and 1 more" costs as many characters as the field name it is hiding, so
  // the cut only happens when it actually shortens the line.
  if (labels.length <= DRAFT_SUMMARY_MAX + 1) return labels.join(', ');
  const rest = labels.length - DRAFT_SUMMARY_MAX;
  return `${labels.slice(0, DRAFT_SUMMARY_MAX).join(', ')} and ${rest} more`;
}

// Drafts are short-lived by nature, so "4 hours ago" answers the real question
// (is this still the thing I was doing?) better than a timestamp. Past a week
// that stops being true, so it falls back to the date.
function draftRelativeTime(iso) {
  const then = new Date(iso);
  if (isNaN(then)) return 'at an unknown time';
  const secs = Math.round((Date.now() - then.getTime()) / 1000);
  if (secs < 45) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return `on ${formatDate(String(iso).slice(0, 10))}`;
}

function renderDraftsList() {
  const list = document.getElementById('drafts-list');
  const empty = document.getElementById('drafts-empty');
  const lead = document.querySelector('.drafts-lead');
  if (!list || !empty) return;
  if (drafts.length === 0) {
    list.innerHTML = '';
    empty.hidden = false;
    if (lead) lead.hidden = true;
    return;
  }
  empty.hidden = true;
  if (lead) lead.hidden = false;
  list.innerHTML = sortDraftsNewestFirst(drafts).map(d => {
    const name = (d.productName || '').trim();
    const summary = draftFilledSummary(d);
    const summaryMarkup = summary
      ? `<span class="draft-filled">Filled in: ${escapeHtml(summary)}</span>`
      : '';
    return `<div class="draft-row">
      <div class="draft-info">
        <span class="draft-name${name ? '' : ' draft-name-blank'}">${escapeHtml(name || 'Untitled draft')}</span>
        <span class="draft-when">Saved ${escapeHtml(draftRelativeTime(d.updatedAt))}</span>
        ${summaryMarkup}
      </div>
      <div class="draft-actions">
        <button type="button" class="btn btn-primary draft-resume" data-id="${escapeHtml(d.id)}">Resume</button>
        <button type="button" class="btn draft-delete" data-id="${escapeHtml(d.id)}">Delete</button>
      </div>
    </div>`;
  }).join('');
}

function openDraftsDialog() {
  renderDraftsList();
  document.getElementById('drafts-dialog')?.showModal();
}

function closeDraftsDialog() {
  document.getElementById('drafts-dialog')?.close();
}

// Reopen the Add dialog exactly as the draft left it. Goes through
// openAddDialog so the selects, the bundle picker and the image preview are
// all set up the usual way, then overwrites every field from the draft.
function resumeDraft(id) {
  const d = drafts.find(x => x.id === id);
  if (!d) { toast('That draft is no longer there.'); renderDraftsList(); return; }
  closeDraftsDialog();
  openAddDialog();
  resumingDraftId = d.id; // after openAddDialog, which clears it
  const f = form();
  // Re-run with the draft as `current` so a type / store / card the draft used
  // is present in its dropdown even if nothing else in the data uses it.
  populateFormSelects(d);
  for (const key of FIELDS) {
    if (key === 'id' || key === 'createdAt') continue;
    const el = f.elements[key];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!d[key];
    else el.value = d[key] ?? '';
  }
  setBundleSizeVisibility();
  setUpcStatus('');
  syncAmazonCheckLink(d.upc || '');
  syncAsinField();
  syncDialogImagePreview();
  document.getElementById('dialog-title').textContent = 'Resume draft';
}

// Deleting a draft throws away typing, so it goes through the shared confirm
// dialog. A toast cannot be answered, so it is the wrong shape for a decision.
function confirmDeleteDraft(id) {
  const d = drafts.find(x => x.id === id);
  if (!d) return;
  const name = (d.productName || '').trim();
  document.getElementById('confirm-message').textContent = name
    ? `Delete the draft "${name}"? This cannot be undone.`
    : 'Delete this untitled draft? This cannot be undone.';
  const cd = document.getElementById('confirm-dialog');
  const yes = document.getElementById('confirm-yes');
  const no = document.getElementById('confirm-no');
  const cleanup = () => { yes.onclick = null; no.onclick = null; };
  yes.onclick = async () => {
    yes.disabled = true;
    try {
      await removeDraft(id);
      toast('Draft deleted');
    } catch {}
    finally { yes.disabled = false; }
    cd.close();
    cleanup();
    // Stay on the picker, falling back to its empty state, rather than closing
    // it out from under someone who may have more than one to clear.
    renderDraftsList();
  };
  no.onclick = () => { cd.close(); cleanup(); };
  cd.showModal();
}

// A draft has done its job once the product it was holding is saved. Not
// awaited: the product is already stored, and the only cost of a failed
// cleanup is a stale row in the picker, not lost data.
function discardResumedDraft() {
  const id = resumingDraftId;
  if (!id) return;
  resumingDraftId = null;
  removeDraft(id).catch(err => console.warn('Draft cleanup failed:', err));
}

/* ---------- v0.14.1 quick-finish dialog ---------- */
// Lightweight "mark this active product as finished" flow. The full Edit
// dialog works for this too, but on mobile especially the path is heavy
// (open dialog → scroll to End date field → date picker → save). This is
// one tap → confirm date → done. Defaults to today; user can change.

let pendingFinishId = null;

function openFinishDialog(productId) {
  const p = products.find(x => x.id === productId);
  if (!p) return;
  if (!isActive(p)) {
    // Defensive — the Finish button is only rendered for active rows, but
    // just in case it gets fired on something else, fall back to Edit.
    openEditDialog(productId);
    return;
  }
  pendingFinishId = productId;
  const dlg = document.getElementById('finish-dialog');
  const lead = document.getElementById('finish-lead');
  const dateInput = document.getElementById('finish-date');
  if (!dlg || !lead || !dateInput) return;
  lead.textContent = `When did you finish "${p.productName || 'this product'}"?`;
  dateInput.value = todayLocalISODate();
  dateInput.min = p.startDate || ''; // can't end before start
  dateInput.max = todayLocalISODate(); // can't end in the future
  if (!dlg.open) dlg.showModal();
  // Focus the date input so the user can immediately tap to change or just
  // confirm with Enter.
  requestAnimationFrame(() => { try { dateInput.focus(); } catch {} });
}

function closeFinishDialog() {
  pendingFinishId = null;
  const dlg = document.getElementById('finish-dialog');
  if (dlg && dlg.open) dlg.close();
}

async function confirmFinish() {
  const id = pendingFinishId;
  if (!id) return;
  const p = products.find(x => x.id === id);
  if (!p) { closeFinishDialog(); return; }
  const dateInput = document.getElementById('finish-date');
  const endDate = dateInput?.value || todayLocalISODate();
  if (p.startDate && endDate < p.startDate) {
    toast('End date can\'t be before the start date.');
    return;
  }
  const btn = document.getElementById('finish-confirm');
  if (btn) btn.disabled = true;
  let finished = null;
  try {
    const updated = { ...p, endDate };
    await saveProduct(updated);
    toast(`"${p.productName || 'Product'}" marked finished.`);
    logActivity('edit', updated, 'finished via quick-finish');
    closeFinishDialog();
    finished = updated;
  } catch {
    // toast already shown by saveProduct
  } finally {
    if (btn) btn.disabled = false;
  }
  // v0.37.0: only after a successful save, so a failed Finish never leads to
  // opening a new one.
  if (finished) offerNextFromInventory(finished);
}

/* ---------- v0.20.1 quick Start (inventory → active) ---------- */

// Mirror of the Finish dialog flow, but for the inventory → active
// transition. Inventory products have no startDate; clicking Start opens
// a tiny dialog with today pre-filled, confirm sets startDate and the
// product flips to active. Saves the user from opening the full Edit
// dialog just to set one date.

let pendingStartId = null;
let startIsNextOffer = false; // v0.37.0: the dialog was opened by Finish
let startGuardTimer = 0;
const START_GUARD_MS = 600;

// v0.37.0: point the dialog at one unit. Keeps a date the user already typed
// when they switch products, moving it only if that unit was bought later.
function setStartTarget(p, date) {
  pendingStartId = p.id;
  const dateInput = document.getElementById('start-date');
  // Can't start using something before you bought it, or in the future.
  dateInput.min = p.purchaseDate || '';
  dateInput.max = todayLocalISODate();
  dateInput.value = p.purchaseDate && date < p.purchaseDate ? p.purchaseDate : date;
}

function setStartDialogText({ title, lead, cancel, confirm }) {
  document.getElementById('start-title').textContent = title;
  document.getElementById('start-lead').textContent = lead;
  document.getElementById('start-cancel').textContent = cancel;
  document.getElementById('start-confirm').textContent = confirm;
}

function openStartDialog(productId) {
  const p = products.find(x => x.id === productId);
  if (!p) return;
  if (!isInventory(p)) {
    // Defensive — Start is only rendered on inventory rows, but if
    // something fires it on a non-inventory product, fall back to Edit.
    openEditDialog(productId);
    return;
  }
  const dlg = document.getElementById('start-dialog');
  const dateInput = document.getElementById('start-date');
  if (!dlg || !dateInput) return;
  // v0.37.0: the dialog is shared with the offer after Finish, so put back
  // everything that mode changes.
  startIsNextOffer = false;
  clearTimeout(startGuardTimer);
  document.getElementById('start-confirm').disabled = false;
  document.getElementById('start-pick-field').hidden = true;
  setStartDialogText({
    title: 'Start product',
    lead: `When did you start using "${p.productName || 'this product'}"?`,
    cancel: 'Cancel',
    confirm: 'Mark started'
  });
  setStartTarget(p, todayLocalISODate());
  if (!dlg.open) dlg.showModal();
  // Focus so the user can immediately tap to change or hit Enter to confirm.
  requestAnimationFrame(() => { try { dateInput.focus(); } catch {} });
}

// v0.37.0: unopened units that could follow a product that was just finished,
// best match first: same pack, then the same product, then anything else of the
// same type. Identical units become one entry with a count, and the unit handed
// out is the lowest pack number, then the oldest purchase.
function nextFromInventory(done) {
  const text = v => String(v ?? '').trim().toLowerCase();
  const digits = v => String(v ?? '').replace(/\D/g, '').replace(/^0+/, '');
  const same = (a, b) => !!a && a === b;
  const rank = p => {
    if (same(done.bundleId, p.bundleId)) return 0;
    if (same(digits(done.upc), digits(p.upc)) || same(text(done.asin), text(p.asin))
      || same(text(done.productName), text(p.productName))) return 1;
    return same(text(done.productType), text(p.productType)) ? 2 : null;
  };
  const units = products
    .filter(p => p.id !== done.id && isInventory(p))
    .map(p => ({ p, rank: rank(p) }))
    .filter(u => u.rank !== null);
  const position = p => Number(p.bundlePosition) || Infinity;
  const oldest = (a, b) => (a || '9999').localeCompare(b || '9999');
  units.sort((a, b) => a.rank - b.rank
    || (a.rank === 0 ? position(a.p) - position(b.p) || 0 : 0)
    || oldest(a.p.purchaseDate, b.p.purchaseDate)
    || position(a.p) - position(b.p) || 0);
  const groups = new Map();
  for (const { p, rank } of units) {
    const key = digits(p.upc) || text(p.asin) || [p.productName, p.size, p.unit].map(text).join('|');
    if (groups.has(key)) groups.get(key).count += 1;
    else groups.set(key, { id: p.id, name: p.productName || 'Unnamed product', rank, count: 1 });
  }
  return [...groups.values()];
}

function offerNextFromInventory(done) {
  const groups = nextFromInventory(done);
  const dlg = document.getElementById('start-dialog');
  if (!groups.length || !dlg || dlg.open) return;
  const best = groups[0];
  const total = groups.reduce((n, g) => n + g.count, 0);
  const name = done.productName || 'this product';
  const type = done.productType ? ` ${done.productType}` : '';
  let lead;
  if (groups.length > 1) lead = `You finished ${name}. ${total} unopened${type} products are in inventory. Pick one to start.`;
  else if (best.rank === 2) lead = `You finished ${name}. None of the same is left, but ${best.name} is unopened under${type}. Start it now?`;
  else if (best.count > 1) lead = `You finished ${name}. ${best.count} more are unopened in inventory. Start one now?`;
  else lead = `You finished ${name}. 1 more is unopened in inventory. Start it now?`;
  setStartDialogText({ title: 'Start the next one?', lead, cancel: 'Not now', confirm: 'Start it' });

  const pick = document.getElementById('start-pick');
  pick.innerHTML = groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(`${g.name} (${g.count} unopened)`)}</option>`).join('');
  pick.value = best.id;
  document.getElementById('start-pick-field').hidden = groups.length < 2;
  setStartTarget(products.find(p => p.id === best.id), done.endDate);
  startIsNextOffer = true;

  // This dialog opens where the Finish one just was, so the second half of a
  // double-click (or a second Enter) would land on "Start it". Hold the button
  // briefly, then focus it. Focus never goes to the date or the dropdown, which
  // would pop a picker open on a phone.
  const btn = document.getElementById('start-confirm');
  btn.disabled = true;
  dlg.showModal();
  dlg.focus();
  clearTimeout(startGuardTimer);
  startGuardTimer = setTimeout(() => {
    btn.disabled = false;
    if (dlg.open && document.activeElement === dlg) btn.focus();
  }, START_GUARD_MS);
}

function changeStartPick() {
  const p = products.find(x => x.id === document.getElementById('start-pick').value);
  if (p) setStartTarget(p, document.getElementById('start-date').value || todayLocalISODate());
}

function closeStartDialog() {
  pendingStartId = null;
  const dlg = document.getElementById('start-dialog');
  if (dlg && dlg.open) dlg.close();
}

async function confirmStart() {
  const id = pendingStartId;
  if (!id || document.getElementById('start-confirm')?.disabled) return;
  const p = products.find(x => x.id === id);
  if (!p) { closeStartDialog(); return; }
  const dateInput = document.getElementById('start-date');
  const startDate = dateInput?.value || todayLocalISODate();
  if (p.purchaseDate && startDate < p.purchaseDate) {
    toast('Start date can\'t be before the purchase date.');
    return;
  }
  if (startDate > todayLocalISODate()) {
    toast('Start date can\'t be in the future.');
    return;
  }
  const btn = document.getElementById('start-confirm');
  if (btn) btn.disabled = true;
  try {
    const updated = { ...p, startDate };
    await saveProduct(updated);
    toast(startIsNextOffer
      ? `Started ${p.productName || 'the next one'}.`
      : `"${p.productName || 'Product'}" marked active.`);
    logActivity('edit', updated, startIsNextOffer ? 'started after finishing the last one' : 'started via quick-start');
    closeStartDialog();
  } catch {
    // toast already shown by saveProduct
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ---------- v0.11.0 read-only share link ---------- */

// Curated subset of product fields to include in the share payload. Skip
// PII (buyer, cardLast4) and internal-only fields (id, bundleId, createdAt,
// notes — could be private). Skip costWithTax — keep it simple.
const SHARE_FIELDS = [
  'productType', 'productName', 'size', 'unit',
  'startDate', 'endDate', 'cost', 'store',
  'upc', 'imageUrl',
  'bundleStatus', 'bundleSize', 'bundlePosition'
];

function encodeShareData(p) {
  const payload = {};
  for (const k of SHARE_FIELDS) {
    if (p[k] !== undefined && p[k] !== '' && p[k] !== null) payload[k] = p[k];
  }
  // UTF-8 safe base64. Use base64url variants (- _) instead of (+ /) so the
  // string is URL-safe without further escaping.
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function buildShareUrl(p) {
  const code = encodeShareData(p);
  // Use a relative path to share.html so the link works whether served from
  // GitHub Pages (https://dev.rizzo.cc/usage/) or a local file.
  // location.origin + pathname's directory + 'share.html#d=...'
  const base = location.origin + location.pathname.replace(/[^/]*$/, '');
  return `${base}share.html#d=${code}`;
}

function openShareDialog(productId) {
  const p = products.find(x => x.id === productId);
  if (!p) return;
  const url = buildShareUrl(p);
  const dlg = document.getElementById('share-dialog');
  const input = document.getElementById('share-url-input');
  const hint = document.getElementById('share-hint');
  if (!dlg || !input || !hint) return;
  input.value = url;
  hint.textContent = '';
  dlg._shareUrl = url;
  dlg._productId = productId; // v0.15.3 — for the PNG export button
  if (!dlg.open) dlg.showModal();
  // Select the URL so the user can quickly Cmd/Ctrl-C as a fallback.
  requestAnimationFrame(() => { try { input.select(); } catch {} });
}

function closeShareDialog() {
  const dlg = document.getElementById('share-dialog');
  if (dlg && dlg.open) dlg.close();
}

async function copyShareLink() {
  const dlg = document.getElementById('share-dialog');
  const hint = document.getElementById('share-hint');
  const url = dlg?._shareUrl;
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    hint.textContent = 'Link copied to clipboard.';
  } catch {
    // Clipboard API can fail on iOS in some contexts. The input is already
    // selected as a fallback; user can hit Cmd-C / long-press → Copy.
    hint.textContent = 'Couldn\'t auto-copy — the link is selected, copy manually.';
  }
}

function openShareInNewTab() {
  const dlg = document.getElementById('share-dialog');
  const url = dlg?._shareUrl;
  if (url) window.open(url, '_blank', 'noopener');
}

/* ---------- v0.16.0 Settings dialog (email reorder reminders) ---------- */

// Loads the current prefs from /users/{uid}/meta/emailPrefs and seeds the
// dialog inputs, then opens it. If no prefs doc exists yet, the toggle
// defaults to off and the email field defaults to the signed-in account
// email (visible in the placeholder hint, not pre-filled, so saving without
// touching the field cleanly omits the override).
async function openSettingsDialog() {
  if (!currentUser) { toast('Please sign in first'); return; }
  const dlg = document.getElementById('settings-dialog');
  const enabledInput = document.getElementById('settings-email-enabled');
  const emailInput = document.getElementById('settings-email-address');
  const hintEl = document.getElementById('settings-email-default-hint');
  const status = document.getElementById('settings-status');
  if (!dlg || !enabledInput || !emailInput) return;

  // v0.34.0: re-render the home-screen help on every open, since the
  // install state can change between opens (user installs, or the browser
  // fires beforeinstallprompt late).
  renderInstallHelp();

  // Reset dialog state every open. Status line is also cleared.
  enabledInput.checked = false;
  emailInput.value = '';
  if (status) { status.textContent = ''; status.className = 'settings-status'; }

  const accountEmail = currentUser.email || '';
  if (hintEl) {
    hintEl.textContent = accountEmail
      ? `Leave blank to use ${accountEmail} (your Google account email).`
      : 'Leave blank to use the email on your Google account.';
  }

  // Seed from Firestore if present. Best-effort — failure just leaves
  // defaults so the user can still toggle/save.
  const prefs = await loadEmailPrefs();
  if (prefs) {
    enabledInput.checked = !!prefs.reorderEmailsEnabled;
    if (prefs.notifyEmail) emailInput.value = prefs.notifyEmail;
  }

  if (!dlg.open) dlg.showModal();
}

function closeSettingsDialog() {
  const dlg = document.getElementById('settings-dialog');
  if (dlg && dlg.open) dlg.close();
}

async function handleSettingsSave() {
  const enabledInput = document.getElementById('settings-email-enabled');
  const emailInput = document.getElementById('settings-email-address');
  const status = document.getElementById('settings-status');
  const saveBtn = document.getElementById('settings-save');
  if (!enabledInput || !emailInput) return;

  const enabled = enabledInput.checked;
  const email = (emailInput.value || '').trim();

  // Lightweight email validation. Empty is fine — the worker falls back to
  // the auth user's email via Identity Toolkit. If the user typed something,
  // it must look like an address.
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (status) { status.textContent = 'That email doesn\'t look right.'; status.className = 'settings-status is-error'; }
    return;
  }

  if (saveBtn) saveBtn.disabled = true;
  try {
    await saveEmailPrefs({ enabled, email });
    closeSettingsDialog();
    toast(enabled ? 'Email reminders on. We\'ll send when something\'s due.' : 'Email reminders off.');
  } catch (e) {
    if (status) { status.textContent = 'Save failed: ' + (e.message || e.code || 'unknown error'); status.className = 'settings-status is-error'; }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

// v0.18.2: one-shot backfill for older products that don't have brand or
// imageUrl set. UPC auto-capture for those fields was added in v0.7.15
// (imageUrl) and v0.15.2 (brand); products created before then are missing
// the data, and the desktop name cell / mobile thumb fall back to no
// image. This walks the current product list, runs each through
// lookupUpc, and applies any brand/imageUrl the UPC database returns
// — without overwriting fields the user has already filled in.
async function handleBackfillBrandImages() {
  const btn = document.getElementById('settings-backfill-btn');
  const status = document.getElementById('settings-backfill-status');
  if (!btn || !status) return;

  // Candidates: tracked products with a UPC that are missing brand OR
  // imageUrl. Favorites are excluded (they have their own catalog flow).
  const candidates = products.filter(p =>
    !p.favorite && p.upc && (!p.brand || !p.imageUrl)
  );

  if (candidates.length === 0) {
    status.textContent = 'Nothing to backfill — every product already has brand and image data.';
    status.className = 'settings-status is-success';
    return;
  }

  btn.disabled = true;
  // v0.24.1: track skip reasons separately so the report tells the user
  // what's actually happening. Three categories:
  //   - skippedNoMatch: UPCitemdb + OpenFoodFacts both have no record for
  //     this UPC. Most common cause for store-brand items (Target Up&Up,
  //     Walmart Equate) and older SKUs. Manual Brand entry is the path.
  //   - skippedNoNewData: UPC matched but the database entry has no
  //     brand string AND no HTTPS image — nothing to add to this product.
  //   - skippedError: network/auth/proxy error. Logged for debugging.
  let updated = 0;
  const skippedNoMatch = [];
  const skippedNoNewData = [];
  const skippedError = [];

  for (let i = 0; i < candidates.length; i++) {
    const p = candidates[i];
    status.textContent = `Looking up ${i + 1} of ${candidates.length}…`;
    status.className = 'settings-status';

    try {
      // v0.24.0: bypass the L1/L2 cache (forceFresh: true) so prior
      // cached misses don't permanently exclude a product from backfill.
      // v0.24.1: lookup goes UPCitemdb → OpenFoodFacts fallback → null.
      // Null means BOTH databases miss; we log to skippedNoMatch.
      const item = await lookupUpc(p.upc, { forceFresh: true });
      if (!item) {
        skippedNoMatch.push({ id: p.id, name: p.productName, upc: p.upc });
        continue;
      }

      const updates = {};
      if (!p.brand && item.brand) {
        const cleaned = String(item.brand).trim();
        if (cleaned) updates.brand = cleaned;
      }
      if (!p.imageUrl && Array.isArray(item.images)) {
        const httpsImage = item.images.find(u => /^https:\/\//i.test(u || ''));
        if (httpsImage) updates.imageUrl = httpsImage;
      }

      if (Object.keys(updates).length === 0) {
        // UPC matched but the entry didn't carry useful data.
        skippedNoNewData.push({ id: p.id, name: p.productName, upc: p.upc });
        continue;
      }

      await saveProduct({ ...p, ...updates });
      updated++;
    } catch (e) {
      console.warn('Backfill failed for', p.upc, e);
      skippedError.push({ id: p.id, name: p.productName, upc: p.upc, err: e?.message || String(e) });
    }

    // Be polite to the UPC database between requests.
    if (i < candidates.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  btn.disabled = false;
  const totalSkipped = skippedNoMatch.length + skippedNoNewData.length + skippedError.length;

  // v0.24.1: split the report by reason so the user knows what to do
  // next. "No match in UPC database" is the most actionable signal —
  // manual Brand entry is the path forward for those.
  const reportLines = [];
  reportLines.push(`Updated ${updated}.`);
  if (skippedNoMatch.length) {
    reportLines.push(`${skippedNoMatch.length} not found in UPC database — open each row and type the Brand manually to get a logo.`);
  }
  if (skippedNoNewData.length) {
    reportLines.push(`${skippedNoNewData.length} matched but the database entry had no brand/image data.`);
  }
  if (skippedError.length) {
    reportLines.push(`${skippedError.length} failed due to errors (see browser console).`);
  }
  status.textContent = reportLines.join(' ');
  status.className = 'settings-status is-success';
  toast(`Backfill: ${updated} updated, ${totalSkipped} skipped.`);

  // v0.24.1: log skipped products to console so the user (or future me)
  // can inspect WHICH products didn't fill in. Helps spot patterns
  // (mistyped UPCs, store-brand items, etc.) and decide whether to
  // manually fix them in the Edit dialog.
  if (totalSkipped) {
    console.groupCollapsed(`Backfill skipped ${totalSkipped} products (click to expand)`);
    if (skippedNoMatch.length) {
      console.info(`No UPC database match (${skippedNoMatch.length}):`, skippedNoMatch);
    }
    if (skippedNoNewData.length) {
      console.info(`Matched but no new data (${skippedNoNewData.length}):`, skippedNoNewData);
    }
    if (skippedError.length) {
      console.warn(`Errors (${skippedError.length}):`, skippedError);
    }
    console.groupEnd();
  }
}

/* ---------- v0.20.0 What's new (user-facing changelog) ---------- */

// Opens the changelog modal, marks the latest version as seen (which
// clears the unread-dot on the version chip), resets the filter to All,
// and renders the entries.
function openChangelog() {
  const dlg = document.getElementById('changelog-dialog');
  if (!dlg) return;
  changelogFilter = 'all';
  syncChangelogFilterUI();
  renderChangelogEntries();
  // Mark the latest version as seen — clears the unread dot.
  if (CHANGELOG.length) {
    setLastChangelogSeen(CHANGELOG[0].version);
    applyChangelogUnreadDot();
  }
  if (!dlg.open) dlg.showModal();
}

function closeChangelog() {
  const dlg = document.getElementById('changelog-dialog');
  if (dlg && dlg.open) dlg.close();
}

// Toggle the .is-active class on the right filter tab so it visually
// reflects the current changelogFilter state.
function syncChangelogFilterUI() {
  for (const btn of document.querySelectorAll('.changelog-filter-tab')) {
    const active = btn.dataset.filter === changelogFilter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  }
}

// Called from filter-tab click handlers. Updates state + re-renders.
function setChangelogFilter(filter) {
  if (!['all', 'new', 'improvement', 'fix'].includes(filter)) return;
  changelogFilter = filter;
  syncChangelogFilterUI();
  renderChangelogEntries();
}

// Re-render the entries body based on the current filter. Groups by
// date (month + year) so multiple same-day entries stack under one date
// header — mirrors the Harvest reference pattern.
function renderChangelogEntries() {
  const host = document.getElementById('changelog-body');
  if (!host) return;

  const entries = changelogFilter === 'all'
    ? CHANGELOG
    : CHANGELOG.filter(e => Array.isArray(e.tags) && e.tags.includes(changelogFilter));

  if (entries.length === 0) {
    host.innerHTML = `<p class="changelog-empty">No ${escapeHtml(changelogFilter)} entries yet.</p>`;
    return;
  }

  // Group consecutive entries sharing the same date for a single
  // date header. CHANGELOG is already in newest-first order, so we just
  // walk linearly and start a new group when the date changes.
  const groups = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && last.date === e.date) {
      last.entries.push(e);
    } else {
      groups.push({ date: e.date, entries: [e] });
    }
  }

  host.innerHTML = groups.map(g => `
    <div class="changelog-date-group">
      <div class="changelog-date">${escapeHtml(formatChangelogDate(g.date))}</div>
      <div class="changelog-entries">
        ${g.entries.map(e => renderChangelogEntry(e)).join('')}
      </div>
    </div>
  `).join('');
}

// Single entry as a card with timeline-dot indicator, pills, title, body.
function renderChangelogEntry(e) {
  const pills = (e.tags || []).map(t => {
    const label = t === 'new' ? 'NEW'
      : t === 'improvement' ? 'Improvement'
      : t === 'fix' ? 'Fix' : String(t);
    return `<span class="changelog-pill changelog-pill-${escapeHtml(t)}">${escapeHtml(label)}</span>`;
  }).join('');
  return `
    <article class="changelog-entry">
      <div class="changelog-entry-dot" aria-hidden="true"></div>
      <div class="changelog-entry-content">
        ${pills ? `<div class="changelog-entry-pills">${pills}</div>` : ''}
        <h3 class="changelog-entry-title">${escapeHtml(e.title)}</h3>
        <p class="changelog-entry-body">${escapeHtml(e.body)}</p>
        <div class="changelog-entry-version">v${escapeHtml(e.version)}</div>
      </div>
    </article>
  `;
}

// Format YYYY-MM-DD → "MAY 11, 2026" (Harvest style). Uses local
// timezone parsing so dates don't shift across midnight UTC.
function formatChangelogDate(iso) {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  }).toUpperCase();
}

// Toggle the .has-unread class on the version chip so CSS can show /
// hide the small primary-blue indicator dot.
function applyChangelogUnreadDot() {
  const chip = document.getElementById('version');
  if (!chip) return;
  chip.classList.toggle('has-unread', hasUnreadChangelog());
}

/* ---------- v0.8.0 price history per UPC ---------- */

let priceHistoryChart = null;

// Build the time-series for a given UPC. Returns sorted-ascending list of
// { product, date, cost, allocCost } points. Filters to entries with a
// usable purchase date and a positive cost. Uses effectiveCost so the
// pre-tax toggle (v0.7.6) carries through naturally.
function getPriceHistoryForUpc(upc) {
  if (!upc) return [];
  return products
    .filter(p => p.upc === upc)
    .map(p => {
      const d = parseLocalDate(p.purchaseDate || p.startDate);
      const eff = effectiveCost(p);
      const alloc = allocatedCost(p);
      return { product: p, date: d, cost: eff, allocCost: alloc };
    })
    .filter(x => x.date && isFinite(x.cost) && x.cost > 0)
    .sort((a, b) => a.date - b.date);
}

// How many same-UPC purchase entries exist? Used to decide whether to
// render the "Price history" button on a row.
function priceHistoryCount(upc) {
  if (!upc) return 0;
  // v0.15.0: favorites excluded — they're catalog refs, not purchase events.
  return products.reduce((n, p) => (!isFavorite(p) && p.upc === upc) ? n + 1 : n, 0);
}

function openPriceHistory(productId) {
  const p = products.find(x => x.id === productId);
  if (!p || !p.upc) return;
  const history = getPriceHistoryForUpc(p.upc);
  if (history.length < 2) {
    toast('Need at least 2 purchases of the same UPC to chart price history.');
    return;
  }

  const dlg = document.getElementById('price-history-dialog');
  document.getElementById('price-history-title').textContent =
    `${p.productName || 'Product'} — Price history`;

  const meta = document.getElementById('price-history-meta');
  const first = history[0];
  const last = history[history.length - 1];
  const change = last.cost - first.cost;
  const changePct = first.cost > 0 ? (change / first.cost) * 100 : 0;
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  meta.innerHTML = `
    <div class="ph-meta-grid">
      <div><span class="ph-meta-label">UPC</span><code>${escapeHtml(p.upc)}</code></div>
      <div><span class="ph-meta-label">Purchases</span><strong>${history.length}</strong></div>
      <div><span class="ph-meta-label">First</span>${money(first.cost)} <span class="ph-meta-sub">on ${formatDate(first.date.toISOString().slice(0, 10))}</span></div>
      <div><span class="ph-meta-label">Latest</span>${money(last.cost)} <span class="ph-meta-sub">on ${formatDate(last.date.toISOString().slice(0, 10))}</span></div>
      <div class="ph-meta-change ph-change-${direction}">
        <span class="ph-meta-label">Change</span>
        <strong>${change > 0 ? '+' : ''}${money(change)}</strong>
        <span class="ph-meta-sub">(${changePct >= 0 ? '+' : ''}${changePct.toFixed(1)}%)</span>
      </div>
    </div>
    ${preTaxMode ? '<div class="ph-meta-note">Showing pre-tax prices.</div>' : '<div class="ph-meta-note">Showing prices with tax (where set).</div>'}
  `;

  // Table body: each entry with delta vs first purchase
  const tbody = document.getElementById('price-history-table').querySelector('tbody');
  tbody.innerHTML = history.map(h => {
    const diff = h.cost - first.cost;
    const cls = diff > 0 ? 'ph-row-up' : diff < 0 ? 'ph-row-down' : '';
    const sign = diff > 0 ? '+' : '';
    const diffText = h === first ? '—' : `${sign}${money(diff)}`;
    return `<tr class="${cls}">
      <td>${formatDate(h.date.toISOString().slice(0, 10))}</td>
      <td class="num">${money(h.cost)}</td>
      <td class="num ph-diff">${diffText}</td>
      <td>${escapeHtml(h.product.store) || '—'}</td>
      <td>${escapeHtml(h.product.buyer) || '—'}</td>
    </tr>`;
  }).join('');

  if (!dlg.open) dlg.showModal();
  // Render chart after dialog is visible so canvas has dimensions
  requestAnimationFrame(() => renderPriceHistoryChart(history));
}

async function renderPriceHistoryChart(history) {
  // v0.17.8: lazy-load Chart.js if it hasn't been pulled in yet (first use
  // of price history before any dashboard visit). Cached after first call.
  await ensureChart();
  if (priceHistoryChart) {
    try { priceHistoryChart.destroy(); } catch {}
    priceHistoryChart = null;
  }
  const canvas = document.getElementById('price-history-canvas');
  if (!canvas) return;
  const labels = history.map(h => formatDate(h.date.toISOString().slice(0, 10)));
  const values = history.map(h => round2(h.cost));
  priceHistoryChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data: values,
        borderColor: '#2b5fd9',
        backgroundColor: 'rgba(43, 95, 217, 0.08)',
        borderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: '#2b5fd9',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        fill: true,
        tension: 0.15
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => money(ctx.parsed.y) } }
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: { callback: v => money(v) },
          grid: { color: '#eef1f7' }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function closePriceHistory() {
  const dlg = document.getElementById('price-history-dialog');
  if (dlg.open) dlg.close();
  if (priceHistoryChart) {
    try { priceHistoryChart.destroy(); } catch {}
    priceHistoryChart = null;
  }
}

/* ---------- v0.7.16 PNG export ---------- */

// html2canvas is ~80KB; lazy-load on first export click via the existing ESM
// CDN pattern the app uses for Chart.js. Cached after first load. Returns
// the html2canvas function (exposed as module default).
let html2canvasModule = null;
async function lazyLoadHtml2Canvas() {
  if (html2canvasModule) return html2canvasModule;
  try {
    const mod = await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm');
    html2canvasModule = mod.default || mod;
    return html2canvasModule;
  } catch (err) {
    toast('Could not load PNG export library: ' + err.message);
    throw err;
  }
}

// Renders a snippet of HTML at exact target dimensions into an off-screen
// container, captures it via html2canvas, downloads as PNG, then removes
// the container. Width/height are the canvas dimensions; the snippet's CSS
// inside should fit those dimensions exactly. We render at 2x device pixel
// ratio so the PNG is crisp on retina displays. Returns a Promise that
// resolves when the file has been triggered for download.
async function captureToPng(html, filename, width, height) {
  const html2canvas = await lazyLoadHtml2Canvas();
  const stage = document.createElement('div');
  stage.className = 'png-export-stage';
  // Off-screen positioning — visually hidden but laid out at full size so
  // the export captures real pixel content (display:none would skip layout).
  stage.style.cssText = `
    position: fixed; left: -10000px; top: 0;
    width: ${width}px; height: ${height}px;
    pointer-events: none;
    background: #ffffff;
  `;
  stage.innerHTML = html;
  document.body.appendChild(stage);
  try {
    // useCORS so the UPCitemdb thumbnails attempt cross-origin loading
    // properly. If CORS isn't supported by the host, the image fails silently
    // and the rest of the card still captures cleanly.
    const canvas = await html2canvas(stage, {
      width, height,
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false
    });
    await new Promise(resolve => {
      canvas.toBlob(blob => {
        if (!blob) { resolve(); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
        resolve();
      }, 'image/png');
    });
  } finally {
    stage.remove();
  }
}

// Build the inner HTML for a 4:3 product card export. Mirrors the on-screen
// card's information density but with controlled padding, larger fonts, and
// a presentation-friendly layout.
function buildProductCardExportHtml(p) {
  const startLabel = p.startDate ? formatDate(p.startDate) : 'Inventory';
  let endLabel = p.endDate ? formatDate(p.endDate) : (isInventory(p) ? 'Inventory' : 'In use');
  const dur = calcDuration(p);
  const durationLine = (dur != null)
    ? (isActive(p) ? `${dur} days running` : isFinished(p) ? `${dur} days total` : '—')
    : '—';
  const eff = effectiveCost(p);
  const costLine = eff > 0 ? money(eff) : '—';
  const perDay = calcCostPerDay(p);
  const perDayLine = perDay != null ? `${moneyPrecise(perDay)}/day` : '—';
  const perUnit = calcCostPerUnit(p);
  const perUnitLine = perUnit != null ? `${moneyPrecise(perUnit)}/${escapeHtml(unitAbbrev(p.unit))}` : '—';
  const sizeLine = p.size && p.unit ? `${escapeHtml(p.size)} ${escapeHtml(p.unit)}` : '—';
  const status = isFinished(p) ? 'Finished' : isActive(p) ? 'Active' : 'Inventory';
  const statusColor = isFinished(p) ? '#5b3ba8' : isActive(p) ? '#2d8a5f' : '#8a5a00';
  const statusBg = isFinished(p) ? '#efe9fb' : isActive(p) ? '#e3f5ec' : '#fff3d6';

  const bundleLine = p.bundleStatus
    ? (p.bundlePosition ? `Bundle ${escapeHtml(p.bundlePosition)} of ${escapeHtml(p.bundleSize || '?')}` : `Bundle of ${escapeHtml(p.bundleSize || '?')}`)
    : '';

  return `
    <div class="exp-card">
      <div class="exp-card-head">
        ${p.imageUrl ? `<img class="exp-card-thumb" src="${escapeHtml(p.imageUrl)}" alt="" crossorigin="anonymous">` : '<div class="exp-card-thumb-fallback"></div>'}
        <div class="exp-card-head-text">
          <div class="exp-card-type">${escapeHtml(p.productType) || ''}</div>
          <div class="exp-card-name">${escapeHtml(p.productName) || '(unnamed)'}</div>
          ${bundleLine ? `<div class="exp-card-bundle">${bundleLine}</div>` : ''}
        </div>
        <div class="exp-card-status" style="background:${statusBg};color:${statusColor}">${status}</div>
      </div>
      <div class="exp-card-grid">
        <div class="exp-card-cell"><span class="exp-label">Started</span><span class="exp-val">${startLabel}</span></div>
        <div class="exp-card-cell"><span class="exp-label">${p.endDate ? 'Ended' : 'Status'}</span><span class="exp-val">${endLabel}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Duration</span><span class="exp-val">${durationLine}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Size</span><span class="exp-val">${sizeLine}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Cost</span><span class="exp-val">${costLine}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Per day</span><span class="exp-val">${perDayLine}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Per unit</span><span class="exp-val">${perUnitLine}</span></div>
        <div class="exp-card-cell"><span class="exp-label">Store</span><span class="exp-val">${escapeHtml(p.store) || '—'}</span></div>
      </div>
      <div class="exp-card-foot">
        <span>Tracked with Usage Tracker</span>
        <span class="exp-card-foot-version">v${APP_VERSION}</span>
      </div>
    </div>
  `;
}

async function exportProductPng(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const safeName = (p.productName || 'product').replace(/[^a-z0-9-]+/gi, '-').slice(0, 40);
  toast('Generating PNG…');
  try {
    await captureToPng(buildProductCardExportHtml(p), `${safeName}-${dateStamp()}.png`, 1200, 900);
    toast('PNG saved');
  } catch (err) {
    toast('Export failed: ' + err.message);
  }
}

// Builds the dashboard export — stats bar + the existing chart canvases as
// images. Uses canvas.toDataURL() to snapshot each Chart.js canvas (since
// html2canvas can't fully reach into Chart.js internals).
function buildDashboardExportHtml({ portrait } = { portrait: false }) {
  const sb = renderStatsForExport();
  const charts = renderChartsForExport();
  const layoutClass = portrait ? 'exp-dash exp-dash-portrait' : 'exp-dash exp-dash-landscape';
  return `
    <div class="${layoutClass}">
      <div class="exp-dash-head">
        <div class="exp-dash-title">Usage Tracker</div>
        <div class="exp-dash-sub">${escapeHtml(currentUser?.displayName || '')} · ${dateStamp()}</div>
      </div>
      <div class="exp-dash-stats">${sb}</div>
      <div class="exp-dash-charts">${charts}</div>
      <div class="exp-dash-foot">
        <span>v${APP_VERSION}</span>
      </div>
    </div>
  `;
}

// Stats tiles for the export — pulls fresh values via the same calculations
// renderStats uses, but as plain divs instead of writing to existing DOM.
function renderStatsForExport() {
  const tracked = trackedOnly();
  const count = tracked.length;
  const active = tracked.filter(isActive).length;
  const inventory = tracked.filter(isInventory).length;
  const finished = tracked.filter(isFinished).length;
  const total = tracked.filter(p => !isInventory(p)).reduce((s, p) => s + (allocatedCost(p) || 0), 0);
  const now = new Date();
  const yr = now.getFullYear();
  const ytdSpend = tracked.reduce((s, p) => {
    if (isInventory(p)) return s;
    const d = parseLocalDate(p.purchaseDate || p.startDate);
    if (!d || d.getFullYear() !== yr) return s;
    return s + (allocatedCost(p) || 0);
  }, 0);
  const tile = (label, value) =>
    `<div class="exp-stat"><div class="exp-stat-label">${label}</div><div class="exp-stat-val">${value}</div></div>`;
  return [
    tile('Tracked', count),
    tile('Active', active),
    tile('Inventory', inventory),
    tile('Finished', finished),
    tile('Total spend', money(total)),
    tile('YTD spend', money(ytdSpend))
  ].join('');
}

// Snapshot each existing Chart.js canvas as a PNG data URL and embed.
// Charts must be rendered (dashboard view active) before this runs;
// the export functions call setView('dashboard') first if needed.
function renderChartsForExport() {
  const ids = ['chart-by-type', 'chart-by-store', 'chart-finished-per-month',
               'chart-perday-by-type', 'chart-count-by-type', 'chart-longest-running',
               // v0.30.0 — configurable time series (skipped below if empty/hidden)
               'chart-cost-per-month', 'chart-avg-per-day', 'chart-avg-lifespan'];
  const titles = {
    'chart-by-type': 'Spend by product type',
    'chart-by-store': 'Spend by store',
    'chart-finished-per-month': 'Products finished per month',
    'chart-perday-by-type': '$/day by product type',
    'chart-count-by-type': 'Purchases by product type',
    'chart-longest-running': 'Longest-running products',
    'chart-cost-per-month': 'Cost per month',
    'chart-avg-per-day': 'Average $/day by month',
    'chart-avg-lifespan': 'Average lifespan by month'
  };
  const blocks = [];
  for (const id of ids) {
    const c = document.getElementById(id);
    if (!c || !(c instanceof HTMLCanvasElement)) continue;
    // v0.30.0: a time-series canvas is hidden when its range has no data —
    // capturing it would paste a blank rectangle into the export.
    if (c.hidden) continue;
    let dataUrl = '';
    try { dataUrl = c.toDataURL('image/png'); } catch { continue; }
    if (!dataUrl) continue;
    blocks.push(`<div class="exp-chart-block">
      <div class="exp-chart-title">${titles[id] || id}</div>
      <img class="exp-chart-img" src="${dataUrl}" alt="">
    </div>`);
  }
  return blocks.join('');
}

async function exportDashboardPng() {
  if (currentView !== 'dashboard') {
    toast('Switch to Dashboard view first');
    return;
  }
  toast('Generating PNG…');
  try {
    await captureToPng(buildDashboardExportHtml({ portrait: false }),
      `dashboard-${dateStamp()}.png`, 1600, 1200);
    toast('Dashboard PNG saved');
  } catch (err) {
    toast('Export failed: ' + err.message);
  }
}

async function exportOverviewPng() {
  if (currentView !== 'dashboard') {
    toast('Switch to Dashboard view first');
    return;
  }
  toast('Generating PNG…');
  try {
    await captureToPng(buildDashboardExportHtml({ portrait: true }),
      `overview-${dateStamp()}.png`, 1000, 1400);
    toast('Overview PNG saved');
  } catch (err) {
    toast('Export failed: ' + err.message);
  }
}

/* ---------- import / export ---------- */

function exportJSON() {
  const payload = {
    app: 'usage-tracker', version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    customTypes: customTypesCache,
    products
  };
  download(JSON.stringify(payload, null, 2), `usage-export-${dateStamp()}.json`, 'application/json');
  toast(`Exported ${products.length} product${products.length === 1 ? '' : 's'}`);
}

function exportCSV() {
  const cols = [
    'id', 'productType', 'productName', 'size', 'unit',
    'startDate', 'endDate', 'durationDays',
    'cost', 'costWithTax', 'allocatedCost', 'costPerUnit', 'costPerDay',
    'bundleStatus', 'bundleSize', 'bundlePosition',
    'store', 'buyer', 'cardLast4',
    'purchaseDate', 'upc', 'asin', 'reminderDays', 'notes'
  ];
  const rows = products.map(p => cols.map(c => {
    let v;
    if (c === 'durationDays') v = calcDuration(p) ?? '';
    else if (c === 'allocatedCost') v = allocatedCost(p) ?? '';
    else if (c === 'costPerUnit') v = calcCostPerUnit(p) ?? '';
    else if (c === 'costPerDay') v = calcCostPerDay(p) ?? '';
    else v = p[c] ?? '';
    return csvCell(v);
  }).join(','));
  download([cols.join(','), ...rows].join('\n'), `usage-export-${dateStamp()}.csv`, 'text/csv');
  toast(`Exported ${products.length} product${products.length === 1 ? '' : 's'}`);
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\n]/.test(s)) return '"' + s.replaceAll('"', '""') + '"';
  return s;
}

function dateStamp() { return new Date().toISOString().slice(0, 10); }

// v0.15.1: today's date in the LOCAL timezone, formatted YYYY-MM-DD. Critical
// for any user-facing date input — `new Date().toISOString().slice(0,10)`
// returns the UTC date, which can be tomorrow when the user is in a negative
// timezone late in the evening. (Reported bug: 4/29 at 10:55pm Eastern showed
// tomorrow's date as "today" for purchaseDate.)
function todayLocalISODate() {
  const d = new Date();
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}

function download(text, filename, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

// Columns the user is expected to fill in via CSV/JSON template — mirrors
// FIELDS minus `id` (auto-generated). Calculated columns from the CSV export
// (durationDays, allocatedCost, costPerUnit, costPerDay) are intentionally
// excluded since they're derived, not stored.
const IMPORT_COLS = [
  'productType', 'productName', 'size', 'unit',
  'startDate', 'endDate', 'cost', 'costWithTax',
  'bundleStatus', 'bundleSize', 'bundlePosition',
  'store', 'buyer', 'cardLast4',
  'purchaseDate', 'upc', 'asin', 'reminderDays', 'notes'
];

function downloadJSONTemplate() {
  // Self-documenting import template. Mirrors the JSON export shape so a user
  // can export, edit in a text editor, and re-import. Placeholder values show
  // the expected format for each field.
  const today = new Date().toISOString().slice(0, 10);
  const template = {
    app: 'usage-tracker',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    _help: {
      instructions: 'Edit the "products" array. Each object may omit "id" (a new one will be generated). All fields are optional except productType, productName, and upc. Dates use YYYY-MM-DD. Leave startDate blank to record an inventory item (purchased but not yet in use). Leave endDate blank for in-use products.',
      productType: 'Underarm | Toothbrush | Toothpaste | Floss | Mouthwash | Facewash | Shampoo | Soap | any custom type you have added',
      unit: 'count | oz | fl oz | lb | g | kg | mL | L | gal | ft | m | pack | roll | sheet | load | serving',
      bundleStatus: 'true if purchased as part of a multi-pack; requires bundleSize and bundlePosition',
      bundleSize: 'total count in the bundle (e.g. 3 for a 3-pack)',
      bundlePosition: 'which item of the bundle this row is (1..bundleSize)',
      reminderDays: 'optional: how many days you expect this one to last, e.g. 60 for denture tablets. Overrides the average learned from finished products of the same type, and is the only way to get a reminder for a type with less than 2 finished. You are nudged at 85% of it (51 days for 60). Leave blank to use the type average.'
    },
    customTypes: [],
    products: [
      {
        productType: 'Toothpaste',
        productName: 'Example Toothpaste',
        size: 4.7,
        unit: 'oz',
        startDate: today,
        endDate: '',
        cost: 3.99,
        costWithTax: 4.29,
        bundleStatus: false,
        bundleSize: '',
        bundlePosition: '',
        store: 'Example Store',
        buyer: 'Me',
        cardLast4: '',
        purchaseDate: today,
        notes: 'Delete this example row before importing.',
        upc: '000000000000'
      }
    ]
  };
  download(JSON.stringify(template, null, 2), `usage-import-template.json`, 'application/json');
  toast('JSON template downloaded — edit and re-import');
}

function downloadCSVTemplate() {
  // CSV template opens cleanly in Excel/Numbers/Sheets. Two example rows show
  // an active product and an inventory product (blank startDate). Delete both
  // example rows and add your own before importing.
  const today = new Date().toISOString().slice(0, 10);
  const examples = [
    {
      productType: 'Toothpaste', productName: 'Example Active Toothpaste',
      size: 4.7, unit: 'oz',
      startDate: today, endDate: '',
      cost: 3.99, costWithTax: 4.29,
      bundleStatus: 'N', bundleSize: '', bundlePosition: '',
      store: 'Example Store', buyer: 'Me', cardLast4: '',
      purchaseDate: today, upc: '000000000000',
      notes: 'Delete this example row before importing.'
    },
    {
      productType: 'Underarm', productName: 'Example Inventory Item',
      size: 2.7, unit: 'oz',
      startDate: '', endDate: '',
      cost: 5.99, costWithTax: 6.44,
      bundleStatus: 'Y', bundleSize: 3, bundlePosition: 2,
      store: 'Example Store', buyer: 'Me', cardLast4: '1234',
      purchaseDate: today, upc: '000000000001',
      notes: 'Blank startDate = inventory (purchased, not in use yet).'
    }
  ];
  const rows = examples.map(ex => IMPORT_COLS.map(c => csvCell(ex[c] ?? '')).join(','));
  const csv = [IMPORT_COLS.join(','), ...rows].join('\n');
  download(csv, `usage-import-template.csv`, 'text/csv');
  toast('CSV template downloaded — open in Excel, edit, save, then re-import');
}

// Minimal RFC-4180 CSV parser. Handles quoted fields with embedded quotes
// (escaped by doubling: `""`), commas, and newlines. Returns an array of rows,
// each row an array of strings. Strips a leading UTF-8 BOM if present (Excel
// loves to add one when saving as CSV).
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\r') { /* swallow; \n handles row break */ }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else field += ch;
    }
  }
  // Flush trailing field/row if file doesn't end with newline
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  // Drop trailing all-empty rows (common when a file ends with \n)
  while (rows.length && rows[rows.length - 1].every(c => c === '')) rows.pop();
  return rows;
}

// Coerce a CSV cell string to a JS value for a given field. The CSV parser
// only produces strings; the rest of the app expects numbers for size/cost
// and booleans for bundleStatus. Empty strings stay empty (blank = unset).
function coerceImportValue(key, raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return key === 'bundleStatus' ? false : '';
  if (key === 'bundleStatus') {
    return /^(true|1|yes|y)$/i.test(s);
  }
  if (key === 'size' || key === 'cost' || key === 'costWithTax' ||
      key === 'bundleSize' || key === 'bundlePosition') {
    const n = Number(s);
    return isFinite(n) ? n : s;
  }
  return s;
}

// Turn a parsed CSV (rows-of-strings) into product objects. First row must be
// the header. Unknown columns are silently ignored so users can add their own
// notes columns without breaking the import.
function csvRowsToProducts(rows) {
  if (rows.length < 2) throw new Error('CSV has no data rows');
  const header = rows[0].map(h => h.trim());
  return rows.slice(1).map(cells => {
    const obj = {};
    header.forEach((col, i) => { obj[col] = cells[i] ?? ''; });
    return obj;
  });
}

async function handleImportFile(file) {
  if (!currentUser) { toast('Please sign in first'); return; }
  const isCSV = /\.csv$/i.test(file.name) || file.type === 'text/csv';
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      let incoming;
      let extraTypes = null;
      if (isCSV) {
        const rows = parseCSV(reader.result);
        incoming = csvRowsToProducts(rows);
      } else {
        const data = JSON.parse(reader.result);
        incoming = Array.isArray(data) ? data : data.products;
        if (!Array.isArray(incoming)) throw new Error('Invalid file: no products array found');
        if (Array.isArray(data.customTypes) && data.customTypes.length) extraTypes = data.customTypes;
      }

      const cleaned = incoming.map(item => {
        const out = { id: item.id || newId() };
        for (const key of FIELDS) {
          if (key === 'id') continue;
          // Only the JSON path produces native types; for CSV, every cell is a
          // string and needs coercing. coerceImportValue is a no-op on already-
          // typed values from JSON since they go straight through `?? ''`.
          const raw = item[key];
          if (raw === undefined || raw === null) {
            out[key] = key === 'bundleStatus' ? false : '';
          } else if (isCSV) {
            out[key] = coerceImportValue(key, raw);
          } else {
            out[key] = raw;
          }
        }
        return out;
      });

      let added = 0;
      for (const item of cleaned) {
        await setDoc(productDoc(item.id), item);
        added++;
      }

      if (extraTypes) {
        const merged = [...new Set([...customTypesCache, ...extraTypes])];
        await saveCustomTypes(merged);
      }

      toast(`Imported ${added} product${added === 1 ? '' : 's'}`);
    } catch (err) {
      toast('Import failed: ' + err.message);
    }
  };
  reader.onerror = () => toast('Could not read file');
  reader.readAsText(file);
}

/* ---------- legacy localStorage migration ---------- */

async function offerLegacyMigration(uid) {
  const legacyRaw = localStorage.getItem(LEGACY_PRODUCTS_KEY);
  if (!legacyRaw) return;
  let legacy;
  try { legacy = JSON.parse(legacyRaw); } catch { return; }
  if (!Array.isArray(legacy) || legacy.length === 0) return;

  // Only offer if this account's Firestore is empty
  const snap = await getDocs(productsColl(uid));
  if (!snap.empty) return;

  const n = legacy.length;
  if (!confirm(`Found ${n} product${n === 1 ? '' : 's'} saved locally from testing.\n\nUpload to your account so they sync across devices?`)) {
    return;
  }

  try {
    for (const p of legacy) {
      const id = p.id || newId();
      await setDoc(productDoc(id, uid), { ...p, id });
    }
    const legacyTypes = JSON.parse(localStorage.getItem(LEGACY_TYPES_KEY) || '[]');
    if (Array.isArray(legacyTypes) && legacyTypes.length) {
      await setDoc(typesDoc(uid), { types: legacyTypes });
    }
    // Archive, don't delete
    localStorage.setItem(LEGACY_PRODUCTS_KEY + '.migrated', legacyRaw);
    localStorage.removeItem(LEGACY_PRODUCTS_KEY);
    if (legacyTypes.length) {
      localStorage.setItem(LEGACY_TYPES_KEY + '.migrated', localStorage.getItem(LEGACY_TYPES_KEY));
      localStorage.removeItem(LEGACY_TYPES_KEY);
    }
    toast(`Migrated ${n} product${n === 1 ? '' : 's'} to your account`);
  } catch (e) {
    toast('Migration failed: ' + e.message);
  }
}

/* ---------- UPC camera scanner (ZXing, lazy-loaded) ---------- */

async function loadZXing() {
  if (!zxingModule) {
    zxingModule = await import("https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/+esm");
  }
  return zxingModule;
}

function setScannerHint(text, isError = false) {
  const hint = document.getElementById('scanner-hint');
  hint.textContent = text;
  hint.classList.toggle('is-error', !!isError);
}

async function openScanner() {
  const dlg = document.getElementById('scanner-dialog');
  const video = document.getElementById('scanner-video');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('This browser does not support camera access.');
    return;
  }

  setScannerHint('Starting camera…');
  if (!dlg.open) dlg.showModal();

  try {
    const { BrowserMultiFormatReader } = await loadZXing();
    const reader = new BrowserMultiFormatReader();
    // decodeFromConstraints opens the camera with the given getUserMedia constraints
    // and calls the callback on each decode attempt. We stop on first valid result.
    scannerControls = await reader.decodeFromConstraints(
      { video: { facingMode: { ideal: 'environment' } } },
      video,
      (result, _err, controls) => {
        if (result) {
          try { controls.stop(); } catch {}
          scannerControls = null;
          handleScanResult(result.getText());
        }
      }
    );
    setScannerHint('Point your camera at the barcode.');
  } catch (e) {
    console.error('Scanner failed to start:', e);
    setScannerHint(describeCameraError(e), true);
  }
}

function handleScanResult(text) {
  closeScanner();
  const upcInput = form().elements.upc;
  if (upcInput) {
    upcInput.value = text;
    upcInput.dispatchEvent(new Event('input', { bubbles: true }));
    // The 'input' event listener already calls syncAmazonCheckLink(),
    // but explicit here too for clarity in case the listener was bypassed.
    syncAmazonCheckLink(text);
  }
  toast('Scanned UPC: ' + text);
  // Fire-and-forget — lookup will drive the confirm dialog when it resolves
  lookupAndOfferUpc(text, { fromScan: true });
}

function closeScanner() {
  if (scannerControls) {
    try { scannerControls.stop(); } catch {}
    scannerControls = null;
  }
  const video = document.getElementById('scanner-video');
  if (video && video.srcObject) {
    try { video.srcObject.getTracks().forEach(t => t.stop()); } catch {}
    video.srcObject = null;
  }
  const dlg = document.getElementById('scanner-dialog');
  if (dlg.open) dlg.close();
}

function describeCameraError(e) {
  const name = (e && e.name) || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Camera permission denied. Enable camera access for this site in your browser settings and try again.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No camera found on this device.';
  }
  if (name === 'NotReadableError') {
    return 'Camera is in use by another app. Close it and try again.';
  }
  return 'Could not start camera: ' + ((e && e.message) || e);
}

/* ---------- UPC database lookup (UPCitemdb trial via Apps Script proxy) ----------
 * UPCitemdb's free `/prod/trial/lookup` endpoint serves
 *   `Access-Control-Allow-Origin: https://www.upcitemdb.com`
 * which means browsers refuse every fetch made from any other origin (including
 * dev.rizzo.cc). v0.7.20 routes the call through a Google Apps Script
 * Web App the user deployed; Apps Script makes the request server-to-server (no
 * CORS), wraps the JSON, and returns it with a permissive `Access-Control-Allow-
 * Origin: *` so the browser is happy.
 *
 * Response shape from proxy is the same as direct UPCitemdb:
 *   { code: "OK", total: N, items: [{ ean, upc, title, brand, category, size, ... }] }
 *   { code: "EXCEED_LIMIT", message: "Rate limit exceeded" }
 *   { code: "INVALID_QUERY" }   // not enough digits etc.
 *
 * Important: UPCitemdb rate-limits the trial endpoint per IP. Apps Script
 * shares its IPs across thousands of users, so the 100/day quota for whichever
 * Google IP we land on is often already burned by other users. Lookups fail
 * with EXCEED_LIMIT in those windows — we surface that clearly. The
 * upcCache below also caches OK results so repeats within a session are free.
 */

const UPCITEMDB_URL = 'https://script.google.com/macros/s/AKfycbxYQmtqVQIrXZa1w14pgCkfu54xJDQxH2PxlLVfJzVPAisVCU8hhxp0903701AmdaAp/exec';

// v0.7.21: OpenFoodFacts fallback. Free, open data, browser-friendly CORS
// (Access-Control-Allow-Origin: *). Coverage skews food/beverage but they
// have grown to include personal-care products (toothpaste, soap, shampoo,
// deodorant) over the years. Reasonable last-resort when UPCitemdb misses
// or returns EXCEED_LIMIT. The `fields` query trims their response from
// ~140KB to a few hundred bytes — they're generous about server load but
// no point in shipping all the metadata over the wire.
const OPENFOODFACTS_URL = 'https://world.openfoodfacts.org/api/v2/product';
const OPENFOODFACTS_FIELDS = 'code,product_name,product_name_en,brands,quantity,image_url,categories,categories_tags';
const upcCache = new Map(); // upc -> item (or null if no match)
let pendingUpcLookup = null;
let pendingUpcCode = null; // the UPC whose confirm dialog is currently open

function setUpcStatus(text, kind = '') {
  const el = document.getElementById('upc-status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.remove('is-busy', 'is-error', 'is-ok');
  if (kind) el.classList.add(`is-${kind}`);
}

// v0.9.0 — Amazon search link below the UPC field. Hidden until the UPC
// reaches 8+ digits, then becomes a link to amazon.com search.
//
// v0.10.1 — Amazon's UPC indexing is sparse: searching by raw UPC alone
// often returns "no results" even for products that DO sell on Amazon,
// because the UPC isn't part of every listing's searchable text. The
// product *name* is far more reliable — Amazon's relevance search is
// built for natural language. We now prefer productName when the form
// has one, and fall back to UPC only if the name field is empty.
function syncAmazonCheckLink(rawUpc) {
  const a = document.getElementById('upc-check-amazon');
  if (!a) return;
  const code = normalizeUpc(rawUpc);
  if (code.length < 8) {
    a.hidden = true;
    a.href = '#';
    return;
  }
  // Prefer productName if available — much higher hit rate on Amazon than
  // raw UPC. The form may already have a name from UPC lookup auto-fill,
  // from continue-bundle, from edit-existing, or from manual entry.
  let query = code;
  try {
    const f = form();
    const name = (f.elements.productName?.value || '').trim();
    if (name) query = name;
  } catch {}
  a.hidden = false;
  a.href = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
}

function normalizeUpc(code) {
  return String(code || '').replace(/\D/g, '');
}

// v0.28.0: Amazon ASIN handling.
// An ASIN is a 10-char alphanumeric id (products usually start "B0"). Accept
// either a bare ASIN or a pasted Amazon URL and pull the ASIN out of it
// (/dp/XXXXXXXXXX, /gp/product/XXXXXXXXXX, /product/XXXXXXXXXX, or ?asin=...).
// Returns an uppercased 10-char ASIN, or '' if none can be extracted (for a
// bare 10-char token we uppercase and keep it; anything else → '').
function normalizeAsin(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const urlMatch = s.match(/(?:\/dp\/|\/gp\/product\/|\/product\/|[?&]asin=)([A-Z0-9]{10})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  const bare = s.match(/^([A-Za-z0-9]{10})$/);
  if (bare) return bare[1].toUpperCase();
  return '';
}

// v0.32.0 — ASIN-driven form fill.
//
// Why this matches local history instead of calling an API: there is no free
// ASIN -> product lookup. UPCitemdb (our UPC source) has no ASIN index — a
// keyword search for an ASIN returns NOT_FOUND, and passing one as `upc`
// returns INVALID. Amazon's own Product Advertising API needs affiliate
// credentials. Verified against the live endpoints, not assumed.
//
// What DOES work, and is arguably more useful for a repeat-purchase tracker:
// the ASIN of something you are buying again is almost always an ASIN you have
// already recorded. So we match against the user's own products first, then the
// session UPC cache (whose UPCitemdb items carry an `asin` field — confirmed:
// UPC 012044039540 returns asin B00B30SHBA).
//
// Note the reverse direction already works and needs no help here: a UPC lookup
// fills the ASIN in automatically (v0.28.0), because UPCitemdb returns it.

// Most recent tracked product carrying this ASIN. Favorites are eligible —
// a catalog entry is exactly the kind of thing worth copying from.
function findProductByAsin(asin) {
  if (!asin) return null;
  const matches = products.filter(p => normalizeAsin(p.asin) === asin);
  if (!matches.length) return null;
  matches.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return matches[0];
}

// Any UPCitemdb item cached this session whose asin matches. Cheap (in-memory)
// and covers "I looked this UPC up a minute ago" without a second API call.
function findCachedItemByAsin(asin) {
  if (!asin) return null;
  for (const item of upcCache.values()) {
    if (item && normalizeAsin(item.asin) === asin) return item;
  }
  return null;
}

function setAsinStatus(text, kind = '') {
  const el = document.getElementById('asin-status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.remove('is-busy', 'is-error', 'is-ok');
  if (kind) el.classList.add(`is-${kind}`);
}

// Catalog-ish fields worth copying from a previous purchase. Deliberately
// excludes dates, cost and bundle info — those describe a specific purchase,
// not the product.
// v0.36.0: reminderDays included for the same reason Duplicate carries it —
// the expected lifespan belongs to the product, not to one purchase of it.
const ASIN_CARRY_FIELDS = ['productType', 'productName', 'brand', 'size', 'unit', 'upc', 'imageUrl', 'reminderDays'];

function lookupAsinAndFill() {
  const f = form();
  const raw = (f.elements.asin?.value || '').trim();
  if (!raw) { setAsinStatus('Enter an ASIN or paste an Amazon link first.', 'error'); return; }

  const asin = normalizeAsin(raw);
  if (!asin) {
    setAsinStatus('That does not look like an ASIN or an Amazon product URL.', 'error');
    return;
  }
  // Normalising a pasted URL down to the bare ASIN is itself useful feedback.
  if (f.elements.asin.value !== asin) {
    f.elements.asin.value = asin;
    syncAsinField();
  }

  // 1. A product you've already tracked under this ASIN.
  const prior = findProductByAsin(asin);
  if (prior) {
    const filled = [];
    for (const key of ASIN_CARRY_FIELDS) {
      const el = f.elements[key];
      if (!el) continue;
      const val = prior[key];
      if (val == null || val === '') continue;
      if ((el.value ?? '').toString().trim() !== '') continue; // never clobber typed input
      el.value = val;
      filled.push(key);
    }
    syncDialogImagePreview();
    syncAmazonCheckLink(f.elements.upc?.value || '');
    setAsinStatus(
      filled.length
        ? `Filled from "${prior.productName || 'a saved product'}" (${filled.length} field${filled.length === 1 ? '' : 's'}).`
        : `Matched "${prior.productName || 'a saved product'}" — every field was already filled in.`,
      'ok'
    );
    return;
  }

  // 2. A UPCitemdb item cached this session that carries this ASIN.
  const cached = findCachedItemByAsin(asin);
  if (cached) {
    applyUpcItemToForm(cached);
    setAsinStatus('Filled from a UPC lookup you ran earlier this session.', 'ok');
    return;
  }

  // 3. Nothing local, and no API can resolve it — say so plainly and point at
  // the path that does work (UPC), rather than failing silently.
  setAsinStatus(
    'No saved product with that ASIN. Amazon has no free product lookup, so enter the UPC and press its Look up to auto-fill — that also fills the ASIN in for you.',
    'error'
  );
}

function amazonUrlForAsin(asin) {
  return `https://www.amazon.com/dp/${encodeURIComponent(asin)}`;
}

// v0.28.0: show the ASIN field only when it's relevant — the store is Amazon,
// or an ASIN is already saved on the product (so an existing value is never
// hidden). Also keeps the inline "Open on Amazon" direct link in sync with the
// current (normalized) ASIN value.
function syncAsinField() {
  const wrap = document.getElementById('asin-field-wrap');
  if (!wrap) return;
  let storeVal = '';
  let asinVal = '';
  try {
    const f = form();
    storeVal = (f.elements.store?.value || '').trim();
    asinVal = (f.elements.asin?.value || '').trim();
  } catch {}
  const isAmazon = /amazon/i.test(storeVal);
  wrap.hidden = !(isAmazon || asinVal);

  const link = document.getElementById('asin-open-amazon');
  if (link) {
    const asin = normalizeAsin(asinVal);
    if (asin) {
      link.hidden = false;
      link.href = amazonUrlForAsin(asin);
    } else {
      link.hidden = true;
      link.href = '#';
    }
  }
}

/* v0.7.21: three-tier UPC lookup pipeline with persistent caching.
 *
 *   1. L1 in-memory `upcCache` Map — same-session repeat lookups are free.
 *   2. L2 Firestore `/users/{uid}/upcCache/{upc}` — cross-session, cross-device
 *      cache. Once we've ever resolved a UPC, we never hit a live API for it
 *      again unless the user signs out / clears their data.
 *   3. L3 live API chain — UPCitemdb (via Apps Script proxy) first, with
 *      OpenFoodFacts as a fallback when UPCitemdb misses or rate-limits.
 *      First successful lookup wins; result is written to both caches.
 *
 * The cached doc shape carries enough metadata to debug / re-source later:
 *   { upc, source: 'upcitemdb' | 'openfoodfacts' | 'miss', cachedAt, item }
 * `source: 'miss'` is also cached so we don't re-pound APIs for known dead UPCs.
 */

function upcCacheDoc(code, uid = currentUser?.uid) {
  return doc(db, 'users', uid, 'upcCache', code);
}

async function readPersistedUpc(code) {
  if (!currentUser) return null;
  try {
    const snap = await getDoc(upcCacheDoc(code));
    if (!snap.exists()) return null;
    return snap.data() || null;
  } catch (e) {
    console.warn('UPC cache read failed:', e);
    return null;
  }
}

async function writePersistedUpc(code, source, item) {
  if (!currentUser) return;
  try {
    await setDoc(upcCacheDoc(code), {
      upc: code,
      source,
      cachedAt: new Date().toISOString(),
      item: item || null
    });
  } catch (e) {
    // Non-fatal — fall back to in-memory cache for the rest of this session.
    console.warn('UPC cache write failed:', e);
  }
}

// Live UPCitemdb call via the Apps Script proxy. Returns:
//   { item: <usable item> }   on success
//   { error: 'EXCEED_LIMIT' | 'INVALID_QUERY' | 'NETWORK' | 'PARSE' | 'HTTP' }  on failure
//   { item: null }            on success-but-no-match
async function callUpcItemDb(code) {
  try {
    // v0.15.3: cache: 'no-store' bypasses any browser HTTP cache. The
    // Apps Script proxy returns no-cache headers, but defensive belt-and-
    // braces. Also helps when retrying after a transient failure.
    const res = await fetch(`${UPCITEMDB_URL}?upc=${encodeURIComponent(code)}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });
    if (!res.ok) {
      console.warn('[UPC lookup] HTTP', res.status, 'for', code);
      return { error: 'HTTP', status: res.status };
    }
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); }
    catch (parseErr) {
      console.warn('[UPC lookup] PARSE failed for', code, '— body starts:', text.slice(0, 200));
      return { error: 'PARSE' };
    }
    if (data && data.code && data.code !== 'OK') {
      console.warn('[UPC lookup] non-OK code:', data.code, data.message || '', 'for', code);
      return { error: data.code, message: data.message };
    }
    const item = (data.items && data.items[0]) || null;
    if (!item) {
      console.info('[UPC lookup] OK but no items for', code, '— response:', data);
    }
    return { item };
  } catch (e) {
    console.error('[UPC lookup] NETWORK error for', code, e);
    return { error: 'NETWORK' };
  }
}

// OpenFoodFacts fallback. Different response shape — we map it to the
// UPCitemdb-style item the rest of the app expects.
async function callOpenFoodFacts(code) {
  try {
    const url = `${OPENFOODFACTS_URL}/${encodeURIComponent(code)}.json?fields=${OPENFOODFACTS_FIELDS}`;
    const res = await fetch(url, { method: 'GET', headers: { 'Accept': 'application/json' } });
    if (!res.ok) return { error: 'HTTP', status: res.status };
    const data = await res.json();
    // OFF returns status:1 if the product is found, status:0 if not
    if (!data || data.status === 0 || !data.product) return { item: null };
    const p = data.product;
    const title = (p.product_name_en || p.product_name || '').trim();
    if (!title) return { item: null };
    // Categories from OFF are comma-separated; take the most specific (last) one.
    const categoryParts = (p.categories || '').split(',').map(s => s.trim()).filter(Boolean);
    const category = categoryParts.length ? categoryParts[categoryParts.length - 1] : '';
    const item = {
      title,
      brand: (p.brands || '').split(',')[0].trim() || '',
      category,
      size: (p.quantity || '').trim(),
      images: p.image_url && /^https:/i.test(p.image_url) ? [p.image_url] : []
    };
    return { item };
  } catch (e) {
    console.error('OpenFoodFacts call failed:', e);
    return { error: 'NETWORK' };
  }
}

async function lookupUpc(rawCode, { forceFresh = false } = {}) {
  const code = normalizeUpc(rawCode);
  if (code.length < 8) return null;

  // L1: in-memory (skipped on forceFresh so explicit Look up always retries)
  if (!forceFresh && upcCache.has(code)) return upcCache.get(code);

  // L2: Firestore persistent cache (also skipped on forceFresh — that's the
  // whole point of the Look up button: bypass cached misses from prior
  // failed attempts and try a fresh API call).
  setUpcStatus('Looking up product…', 'busy');
  if (!forceFresh) {
    const cached = await readPersistedUpc(code);
    if (cached) {
      const item = cached.item || null;
      upcCache.set(code, item);
      if (cached.source === 'miss') {
        setUpcStatus('No match (cached) — tap Look up to retry.', '');
      }
      return item;
    }
  }

  // L3a: live UPCitemdb via proxy
  const primary = await callUpcItemDb(code);
  if (primary.item) {
    upcCache.set(code, primary.item);
    writePersistedUpc(code, 'upcitemdb', primary.item); // fire-and-forget
    return primary.item;
  }

  // L3b: fallback to OpenFoodFacts when UPCitemdb has no result OR
  // hits a recoverable error (rate limit, network blip). Hard parse/HTTP
  // errors aren't worth a fallback — usually means our proxy is broken.
  const shouldFallback = !primary.error || primary.error === 'EXCEED_LIMIT' || primary.error === 'NETWORK';
  if (shouldFallback) {
    const off = await callOpenFoodFacts(code);
    if (off.item) {
      upcCache.set(code, off.item);
      writePersistedUpc(code, 'openfoodfacts', off.item); // fire-and-forget
      return off.item;
    }
  }

  // Both sources exhausted — surface the most informative error.
  if (primary.error === 'EXCEED_LIMIT') {
    setUpcStatus('UPC database busy and fallback found nothing — try again later or enter manually.', 'error');
  } else if (primary.error === 'INVALID_QUERY') {
    setUpcStatus('UPC format not accepted by database — check the digits.', 'error');
  } else if (primary.error === 'PARSE') {
    setUpcStatus('Lookup proxy returned an unexpected response. Enter manually.', 'error');
  } else if (primary.error === 'HTTP' || primary.error === 'NETWORK') {
    setUpcStatus('Lookup failed — check connection or try again.', 'error');
  } else {
    // No error from primary, just no match → cache the miss so we don't
    // re-call the API for this UPC ever again. Reduces wasted quota over time.
    upcCache.set(code, null);
    writePersistedUpc(code, 'miss', null); // fire-and-forget
  }
  return null;
}

/* Kicks off a lookup for whatever is currently in the UPC input.
 * Called on scan result and on UPC input blur (when the value has changed). */
async function lookupAndOfferUpc(rawCode, { fromScan = false, forceFresh = false } = {}) {
  const code = normalizeUpc(rawCode);
  if (!code) { setUpcStatus(''); return; }
  if (code.length < 8) { setUpcStatus('UPC too short to look up.', 'error'); return; }

  pendingUpcLookup = code;
  const item = await lookupUpc(code, { forceFresh });

  // Abort if the user changed the UPC while the request was in flight
  if (pendingUpcLookup !== code) return;
  pendingUpcLookup = null;

  if (!item) {
    // v0.15.3: don't overwrite a more-specific error message that lookupUpc
    // may have already set (e.g. "Lookup failed — check connection",
    // "UPC database busy", "Lookup proxy returned an unexpected response").
    // Only show the generic "No match" message when the status pill is
    // currently neutral (no is-error class).
    const statusEl = document.getElementById('upc-status');
    const hasErrorAlready = statusEl?.classList.contains('is-error');
    if (!hasErrorAlready) {
      if (fromScan) setUpcStatus('No match in UPC database — enter details manually.', '');
      else setUpcStatus('No match — enter details manually.', '');
    }
    return;
  }

  setUpcStatus(`Match: ${item.brand ? item.brand + ' — ' : ''}${item.title || 'unknown'}`, 'ok');
  openUpcMatchDialog(code, item);
}

function openUpcMatchDialog(code, item) {
  pendingUpcCode = code;
  const dlg = document.getElementById('upc-match-dialog');
  document.getElementById('upc-match-code').textContent = code;
  const grid = document.getElementById('upc-match-grid');
  grid.innerHTML = '';

  const rows = [];
  if (item.brand) rows.push(['Brand', item.brand]);
  if (item.title) rows.push(['Title', item.title]);
  if (item.category) rows.push(['Category', item.category]);
  if (item.size) rows.push(['Size', item.size]);
  if (!rows.length) rows.push(['Match', 'Found in database, but no usable fields returned.']);

  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    grid.append(dt, dd);
  }

  // Stash the item on the dialog so the accept handler can read it
  dlg._upcItem = item;
  if (!dlg.open) dlg.showModal();
}

function closeUpcMatchDialog() {
  const dlg = document.getElementById('upc-match-dialog');
  if (dlg.open) dlg.close();
  pendingUpcCode = null;
}

function acceptUpcMatch() {
  const dlg = document.getElementById('upc-match-dialog');
  const item = dlg._upcItem;
  if (item) applyUpcItemToForm(item);
  closeUpcMatchDialog();
}

/* Fill product form from a UPCitemdb item. Only fills empty fields — never
 * overwrites values the user already entered. */
function applyUpcItemToForm(item) {
  const f = form();
  const setIfEmpty = (name, value) => {
    const el = f.elements[name];
    if (!el || value == null || value === '') return;
    if (!el.value) {
      el.value = value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  // Product name: prefer title; drop size suffix if present so it's not duplicated
  const title = (item.title || '').trim();
  if (title) setIfEmpty('productName', title);

  // v0.15.2: capture the brand for the company-logo icon
  const brand = (item.brand || '').trim();
  if (brand) setIfEmpty('brand', brand);

  // v0.28.0: UPCitemdb sometimes includes the Amazon ASIN — capture it so the
  // direct reorder link works without the user hunting it down. Reveal the
  // field since an ASIN now exists even if the store isn't set to Amazon yet.
  const dbAsin = normalizeAsin(item.asin || '');
  if (dbAsin) { setIfEmpty('asin', dbAsin); syncAsinField(); }

  // Product type from category
  const guessedType = guessProductTypeFromCategory(item.category || '');
  if (guessedType) setIfEmpty('productType', guessedType);

  // Size + unit. UPCitemdb's `size` field is unreliable — for many entries
  // it's empty (the user's Old Spice example has size:"" with the actual
  // "6 oz" embedded in the title). Try item.size first, then fall back to
  // parsing from the title. v0.15.4.
  let parsed = parseSizeString(item.size || '');
  if (!parsed && item.title) parsed = findSizeInString(item.title);
  if (parsed) {
    setIfEmpty('size', parsed.size);
    setIfEmpty('unit', parsed.unit);
  }

  // v0.7.15: capture the first HTTPS product image. Reject http:// because
  // GitHub Pages serves us over HTTPS — mixed-content blocks would silently
  // hide the thumbnail. Some UPCitemdb entries return zero images; that's
  // fine, the cell just falls back to no thumbnail.
  if (Array.isArray(item.images)) {
    const httpsImage = item.images.find(u => /^https:\/\//i.test(u || ''));
    if (httpsImage) setIfEmpty('imageUrl', httpsImage);
  }

  syncDialogImagePreview(); // v0.15.1 — show the image we just captured
  toast('Prefilled from UPC database');
}

function guessProductTypeFromCategory(category) {
  const c = (category || '').toLowerCase();
  if (!c) return null;
  // v0.19.0: rule order matters — earlier rules win when categories
  // overlap. More-specific rules (e.g. "facial cleanser") sit above
  // broader ones (e.g. "skincare") so they don't get swallowed.
  const rules = [
    [['toothpaste'], 'Toothpaste'],
    [['toothbrush'], 'Toothbrush'],
    [['floss', 'dental floss'], 'Floss'],
    [['mouthwash'], 'Mouthwash'],
    [['face wash', 'facewash', 'facial cleanser'], 'Facewash'],
    [['shampoo'], 'Shampoo'],
    [['conditioner', 'hair conditioner'], 'Conditioner'],
    [['body wash', 'bar soap', 'hand soap', 'soap'], 'Soap'],
    [['deodorant', 'antiperspirant', 'underarm'], 'Underarm'],
    [['razor', 'shaver', 'razor blade', 'shaving cream', 'shaving gel'], 'Razor'],
    [['tampon', 'pad', 'feminine', 'menstrual', 'period care'], 'Feminine hygiene'],
    [['condom', 'lubricant', 'personal lubricant'], 'Intimate'],
    [['lipstick', 'mascara', 'foundation', 'eyeliner', 'eyeshadow', 'concealer', 'blush', 'makeup', 'cosmetic'], 'Makeup'],
    [['moisturizer', 'lotion', 'serum', 'sunscreen', 'spf', 'skincare', 'skin care'], 'Skincare'],
  ];
  for (const [needles, type] of rules) {
    if (needles.some(n => c.includes(n))) {
      // Only return types that are currently in the user's list — if they've
      // removed the default types, we don't want to resurrect them.
      if (allProductTypes().includes(type)) return type;
    }
  }
  return null;
}

/* Parse "4.8 oz" / "12 fl oz" / "300 mL" into { size, unit } matching one of our supported units. */
function parseSizeString(raw) {
  const UNIT_SET = new Set([
    'count', 'oz', 'fl oz', 'lb', 'g', 'kg', 'mL', 'L',
    'gal', 'ft', 'm', 'pack', 'roll', 'sheet', 'load', 'serving'
  ]);
  // Lowercase alias → canonical unit in our list
  const ALIASES = {
    'oz': 'oz', 'ounce': 'oz', 'ounces': 'oz',
    'fl oz': 'fl oz', 'floz': 'fl oz', 'fluid ounce': 'fl oz', 'fluid ounces': 'fl oz',
    'lb': 'lb', 'lbs': 'lb', 'pound': 'lb', 'pounds': 'lb',
    'g': 'g', 'gram': 'g', 'grams': 'g',
    'kg': 'kg', 'kilogram': 'kg', 'kilograms': 'kg',
    'ml': 'mL', 'milliliter': 'mL', 'milliliters': 'mL',
    'l': 'L', 'liter': 'L', 'liters': 'L',
    'gal': 'gal', 'gallon': 'gal', 'gallons': 'gal',
    'ft': 'ft', 'foot': 'ft', 'feet': 'ft',
    'm': 'm', 'meter': 'm', 'meters': 'm',
    'ct': 'count', 'count': 'count',
    'pack': 'pack', 'packs': 'pack',
    'roll': 'roll', 'rolls': 'roll',
    'sheet': 'sheet', 'sheets': 'sheet',
    'load': 'load', 'loads': 'load',
    'serving': 'serving', 'servings': 'serving'
  };

  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  // "4.8 oz", "12 fl oz"
  const m = s.match(/^([\d.]+)\s*(fl\s*oz|[a-z]+)/i);
  if (!m) return null;
  const size = parseFloat(m[1]);
  if (!isFinite(size)) return null;
  const unitKey = m[2].replace(/\s+/g, ' ').trim();
  const unit = ALIASES[unitKey] || (UNIT_SET.has(unitKey) ? unitKey : null);
  if (!unit) return null;
  return { size, unit };
}

// v0.15.4: scan an arbitrary string (typically a UPCitemdb product title)
// for "<number> <unit>" patterns. Returns the LAST match — product titles
// almost always put the size at the end ("... - 6 oz", "... 4.7 oz").
// Falls through parseSizeString for the canonical-unit normalization. The
// unit alternation covers the same set parseSizeString does, but anchored
// loosely (with \b) instead of matching the whole string.
function findSizeInString(text) {
  if (!text) return null;
  const re = /(\d+(?:\.\d+)?)\s*(fl\s*oz|fluid\s*ounces?|ounces?|oz|lbs?|pounds?|kilograms?|grams?|kg|milliliters?|liters?|gallons?|mL|gal|ft|feet|foot|meters?|count|ct|packs?|rolls?|sheets?|loads?|servings?)\b/gi;
  let last = null;
  let m;
  while ((m = re.exec(text)) !== null) last = m;
  if (!last) return null;
  return parseSizeString(`${last[1]} ${last[2]}`);
}

/* ---------- toast ---------- */

let toastTimer = null;
function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  // v0.15.3: <dialog>.show() puts the toast in the browser top layer so it
  // appears ABOVE any modal dialog. show() is non-modal — doesn't block
  // background interaction. Reset open state if it was already showing so
  // the new message is the visible one.
  try {
    if (el.open) el.close();
    el.show();
  } catch {
    // Fallback: if <dialog> API isn't available for some reason, just
    // toggle visibility via the hidden attribute.
    el.removeAttribute('hidden');
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    try { el.close(); } catch { el.setAttribute('hidden', ''); }
  }, 2800);
}

/* ---------- cost input → $0.00 on blur ---------- */

function formatCostInput(e) {
  const el = e.target;
  if (el.value === '' || el.value == null) return;
  const n = Number(el.value);
  if (!isFinite(n)) return;
  el.value = n.toFixed(2);
}

// v0.15.3: format size input on blur for measurement units. "5" → "5.0",
// "4.7" → "4.7" (preserved). Only applies to weight/volume units where
// decimals make sense; count/pack/roll/sheet/load/serving stay as integers.
const SIZE_DECIMAL_UNITS = new Set(['oz', 'fl oz', 'lb', 'g', 'kg', 'mL', 'L', 'gal', 'ft', 'm']);
function formatSizeInput() {
  const f = form();
  const sizeEl = f.elements.size;
  const unitEl = f.elements.unit;
  if (!sizeEl || !unitEl) return;
  if (sizeEl.value === '' || sizeEl.value == null) return;
  const n = Number(sizeEl.value);
  if (!isFinite(n) || n <= 0) return;
  if (!SIZE_DECIMAL_UNITS.has(unitEl.value)) return;
  // Only reformat when the user typed a whole number (no decimal point) —
  // don't disturb someone who entered "4.7" or "0.5".
  if (Number.isInteger(n) && !sizeEl.value.includes('.')) {
    sizeEl.value = n.toFixed(1);
  }
}

/* ---------- auth UI ---------- */

function showSignedIn(user) {
  document.getElementById('auth-gate').hidden = true;
  document.getElementById('main-wrap').hidden = false;
  document.getElementById('toolbar').hidden = false;
  document.getElementById('user-chip').hidden = false;
  const avatar = document.getElementById('user-avatar');
  if (user.photoURL) { avatar.src = user.photoURL; avatar.hidden = false; }
  else { avatar.hidden = true; }
  document.getElementById('user-name').textContent = user.displayName || user.email || 'Signed in';
}

function showSignedOut() {
  document.getElementById('auth-gate').hidden = false;
  // v0.34.0: first-visit home-screen tip, shown on the signed-out screen
  // because that is the only thing a brand-new visitor sees.
  renderInstallHelp();
  document.getElementById('main-wrap').hidden = true;
  document.getElementById('toolbar').hidden = true;
  document.getElementById('user-chip').hidden = true;
}

// v0.22.0: enter demo mode. Bypasses Firebase Auth entirely, populates
// `products` with the in-memory DEMO_PRODUCTS, shows the main UI, and
// flips a body class so CSS can mark the page as a demo. Subscriptions
// are skipped (subscribeData early-returns when isDemoMode), and the
// save/delete/customTypes paths are intercepted to be in-memory no-ops.
// Sign-out becomes "Exit demo" — strips the ?demo=1 flag and reloads.
function enterDemoMode() {
  // Fake user object so the rest of the app code (which reads
  // currentUser.uid for store paths, currentUser.displayName for the
  // header chip, etc.) has something to work with. The uid is a stable
  // placeholder; no Firestore reads/writes will hit it anyway.
  currentUser = {
    uid: 'demo-user',
    displayName: 'Demo session',
    email: '',
    photoURL: null,
  };
  showSignedIn(currentUser);
  document.body.classList.add('is-demo-mode');

  // Re-label the Sign out button so demo users know it returns to the
  // sign-in screen rather than ending a real session.
  const signoutBtn = document.getElementById('btn-signout');
  if (signoutBtn) {
    signoutBtn.textContent = 'Exit demo';
    signoutBtn.title = 'Exit demo mode and return to the sign-in screen';
  }

  // Show the demo banner inside main-wrap.
  const banner = document.getElementById('demo-banner');
  if (banner) banner.hidden = false;

  // Seed the in-memory state. Subscriptions are skipped in demo, so this
  // is the only data source for the session.
  products = DEMO_PRODUCTS.slice();
  customTypesCache = [];
  // v0.35.0: demo drafts start empty and stay in memory for the session.
  drafts = [];
  renderDraftsButton();
  firstSnapshotSeen = true;
  render();
}

async function doSignIn() {
  const btn = document.getElementById('btn-signin');
  btn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (e) {
    if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
      toast('Sign-in failed: ' + (e.message || e.code));
    }
  } finally {
    btn.disabled = false;
  }
}

async function doSignOut() {
  // v0.22.0: "Sign out" in demo mode means strip ?demo=1 from the URL
  // and reload back to the auth gate. There's no Firebase session to
  // tear down, so calling signOut(auth) would throw with "no current
  // user." Reloading is the cleanest exit.
  if (isDemoMode) {
    const url = new URL(location.href);
    url.searchParams.delete('demo');
    location.href = url.toString();
    return;
  }
  try { await signOut(auth); }
  catch (e) { toast('Sign-out failed: ' + e.message); }
}

/* ---------- v0.23.0 PWA install + service-worker registration ---------- */

// Captured `beforeinstallprompt` event for deferred prompting. The
// browser fires it when the page meets installability criteria
// (manifest + active SW + first-time visit); we save it so the user
// can trigger install on their schedule via the in-app button instead
// of the browser's omnibox icon. Cleared after the prompt is shown
// (single-use per session per browser spec).
let _deferredInstallPrompt = null;

/* v0.34.0 — "Add to home screen" help that always has an answer.
 *
 * The v0.23.0 toolbar button only appears when the browser fires
 * `beforeinstallprompt`. Safari never fires it, so on iOS (the platform where
 * home-screen apps are most used) the button never appeared, and it sat in the
 * signed-in toolbar anyway, so a first-time visitor never saw it either.
 *
 * This renders the right thing for the browser in hand:
 *   installed -> confirm, offer nothing
 *   prompt    -> a real button that triggers the native install
 *   ios       -> the Share -> Add to Home Screen steps
 *   manual    -> generic browser-menu wording (Android Firefox, Samsung)
 *
 * v0.36.1: phones and tablets only. Desktop Chrome and Edge also fire
 * `beforeinstallprompt`, so that event is not proof of a phone: the device is
 * checked first, and on a computer nothing about the home screen is shown.
 */

const INSTALL_HINT_DISMISS_KEY = 'usage.installHintDismissed.v1';

function isStandaloneDisplay() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
  } catch { return false; }
}

// iPadOS 13+ reports itself as MacIntel, so a touch-point check is needed to
// tell an iPad from a desktop Mac.
function isIosLike() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

// v0.36.1: gate for every home-screen surface. `pointer: coarse` is the PRIMARY
// pointer, so a touchscreen laptop with a trackpad does not count, and neither
// does a narrow desktop window.
function isPhoneOrTablet() {
  if (isIosLike() || /Android/i.test(navigator.userAgent || '')) return true;
  try { return window.matchMedia('(pointer: coarse)').matches; } catch { return false; }
}

function installSituation() {
  if (isStandaloneDisplay()) return 'installed';
  if (_deferredInstallPrompt) return 'prompt';
  if (isIosLike()) return 'ios';
  return 'manual';
}

// Inline SVG of the iOS share glyph. Drawn rather than described because
// "the share icon" is not findable by someone who does not already know it.
const IOS_SHARE_SVG = '<svg class="install-inline-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

// Returns { html, needsButton } for a situation. Shared by the Settings
// section and the auth-gate hint so the two can never drift apart.
function installHelpContent(situation, compact) {
  if (situation === 'installed') {
    return { html: '<p class="install-note install-note-ok">You\'re already running the installed app. Nothing to do.</p>', needsButton: false };
  }
  if (situation === 'prompt') {
    return {
      html: '<p class="install-note">Your browser can install it directly.</p>'
          + '<button type="button" class="btn btn-primary install-now-btn">Install Usage Tracker</button>',
      needsButton: true
    };
  }
  if (situation === 'ios') {
    const lead = compact
      ? '<p class="install-note">On iPhone or iPad:</p>'
      : '<p class="install-note">On iPhone and iPad you add it yourself, in three taps:</p>';
    return {
      html: lead
        + '<ol class="install-steps">'
        + '<li>Tap Share ' + IOS_SHARE_SVG + '. If you can\'t see it, tap the three dots first.</li>'
        + '<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>'
        + '<li>Tap <strong>Add</strong>.</li>'
        + '</ol>'
        + '<p class="install-note install-note-quiet">Not using Safari? Most iPhone browsers have this under their own Share button.</p>',
      needsButton: false
    };
  }
  return {
    html: '<p class="install-note">Open your browser\'s menu and look for <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>'
        + '<p class="install-note install-note-quiet">In Chrome on Android, that\'s the three-dot menu.</p>',
    needsButton: false
  };
}

// Renders both surfaces. Called when Settings opens, when the auth gate shows,
// and again if beforeinstallprompt arrives late (it can fire after first paint).
function renderInstallHelp() {
  const situation = installSituation();
  const phone = isPhoneOrTablet();
  const section = document.getElementById('settings-install-section');
  if (section) section.hidden = !phone;

  const settingsHost = document.getElementById('settings-install-body');
  if (settingsHost) {
    const { html, needsButton } = installHelpContent(situation, false);
    settingsHost.innerHTML = html;
    if (needsButton) {
      settingsHost.querySelector('.install-now-btn')?.addEventListener('click', handleInstallClick);
    }
  }

  const hint = document.getElementById('auth-install-hint');
  const hintHost = document.getElementById('auth-install-body');
  if (hint && hintHost) {
    let dismissed = false;
    try { dismissed = localStorage.getItem(INSTALL_HINT_DISMISS_KEY) === '1'; } catch {}
    // Nothing to offer an installed user, and never re-nag a dismissal.
    if (!phone || situation === 'installed' || dismissed) {
      hint.hidden = true;
    } else {
      const { html, needsButton } = installHelpContent(situation, true);
      hintHost.innerHTML = html;
      if (needsButton) {
        hintHost.querySelector('.install-now-btn')?.addEventListener('click', handleInstallClick);
      }
      hint.hidden = false;
    }
  }
}

function dismissInstallHint() {
  try { localStorage.setItem(INSTALL_HINT_DISMISS_KEY, '1'); } catch {}
  const hint = document.getElementById('auth-install-hint');
  if (hint) hint.hidden = true;
}

function applyInstallButtonVisibility() {
  const btn = document.getElementById('btn-install-app');
  if (!btn) return;
  // Hide once the app is running in standalone mode (already installed
  // OR launched from the home screen). display-mode media query catches
  // Chrome / Android / Edge; navigator.standalone catches iOS Safari.
  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  const show = !!_deferredInstallPrompt && !standalone && isPhoneOrTablet();
  btn.hidden = !show;
  // v0.34.0: the prompt can arrive after first paint, which changes what the
  // Settings section and the auth-gate hint should say.
  renderInstallHelp();
}

async function handleInstallClick() {
  const prompt = _deferredInstallPrompt;
  if (!prompt) return;
  // Browser spec: each beforeinstallprompt event is single-use. Clear
  // BEFORE awaiting so a double-click can't fire it twice.
  _deferredInstallPrompt = null;
  applyInstallButtonVisibility();
  try {
    prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice && choice.outcome === 'accepted') {
      toast('App installed. Open it from your home screen anytime.');
    }
  } catch (e) {
    console.warn('Install prompt failed:', e);
  }
}

// Register the service worker. Demo mode still benefits — offline
// shell caching lets ?demo=1 work fully offline. The SW lives at the
// app root so its scope is `/usage/` automatically.
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // Defer registration past the first paint so the SW install (which
  // pre-caches the shell) doesn't compete with the page's own resource
  // fetches. requestIdleCallback when available, setTimeout fallback.
  const schedule = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  schedule(() => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      // Non-fatal — the app works fine without an SW, just not installable.
      console.warn('Service worker registration failed:', err);
    });
  });
}

/* ---------- init ---------- */

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('version').textContent = `v${APP_VERSION}`;
  document.querySelector('meta[name="version"]')?.setAttribute('content', APP_VERSION);
  // v0.25.3: browser tab title now includes the semver so the version
  // is visible everywhere it could be — header chip, OS title bar, and
  // any tab-switching UI (Cmd-Tab, Alt-Tab, pinned tabs). Keeps APP_VERSION
  // as the single source of truth instead of duplicating into the <title>.
  document.title = `Usage Tracker · v${APP_VERSION}`;
  // v0.20.0: apply the unread-dot to the version chip on load so users
  // see at a glance that there's a new changelog entry waiting.
  applyChangelogUnreadDot();

  // v0.23.0: PWA wiring. Register SW (idle-deferred so it doesn't
  // compete with first-paint fetches). Listen for the install prompt
  // event and show our own button when it fires. Also listen for the
  // app-installed event to hide the button after the install completes.
  registerServiceWorker();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    applyInstallButtonVisibility();
  });
  window.addEventListener('appinstalled', () => {
    _deferredInstallPrompt = null;
    applyInstallButtonVisibility();
    toast('Usage Tracker installed.');
  });
  document.getElementById('btn-install-app')?.addEventListener('click', handleInstallClick);
  // v0.34.0: dismissing the first-visit tip is remembered, so it never nags twice.
  document.getElementById('auth-install-dismiss')?.addEventListener('click', dismissInstallHint);
  applyInstallButtonVisibility();

  document.getElementById('btn-signin').addEventListener('click', doSignIn);
  document.getElementById('btn-signout').addEventListener('click', doSignOut);

  // v0.20.0: version chip opens the "What's new" changelog modal.
  // Stop propagation so clicks inside the chip don't bubble into the
  // header brand area.
  document.getElementById('version')?.addEventListener('click', e => {
    e.stopPropagation();
    openChangelog();
  });
  document.getElementById('changelog-close')?.addEventListener('click', closeChangelog);
  document.querySelectorAll('.changelog-filter-tab').forEach(btn => {
    btn.addEventListener('click', () => setChangelogFilter(btn.dataset.filter));
  });

  document.getElementById('btn-add').addEventListener('click', openAddDialog);
  document.getElementById('dialog-close').addEventListener('click', closeDialog);
  document.getElementById('dialog-cancel').addEventListener('click', closeDialog);

  // v0.35.0: drafts. The list is delegated because its rows are re-rendered
  // after every save and delete.
  document.getElementById('dialog-save-draft')?.addEventListener('click', saveDraftFromForm);
  document.getElementById('btn-drafts')?.addEventListener('click', openDraftsDialog);
  document.getElementById('drafts-close')?.addEventListener('click', closeDraftsDialog);
  document.getElementById('drafts-list')?.addEventListener('click', e => {
    const resume = e.target.closest('.draft-resume');
    if (resume) { resumeDraft(resume.dataset.id); return; }
    const del = e.target.closest('.draft-delete');
    if (del) confirmDeleteDraft(del.dataset.id);
  });

  // v0.7.23: keyboard shortcut — `n` opens the Add dialog. Only fires when
  // no text input is focused (so typing "n" in a search/text field stays
  // normal text), and not while modifier keys are held (Ctrl-N opens a new
  // browser window — don't hijack that). Disabled while any dialog is open
  // (the user is busy with a flow).
  document.addEventListener('keydown', e => {
    if (e.key !== 'n' && e.key !== 'N') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (document.querySelector('dialog[open]')) return;
    if (!currentUser) return; // not signed in — Add isn't relevant yet
    e.preventDefault();
    openAddDialog();
  });

  const f = form();
  f.addEventListener('submit', handleSubmit);
  f.elements.bundleStatus.addEventListener('change', setBundleSizeVisibility);
  // v0.10.1: keep the Amazon link in sync as the productName is edited —
  // the link prefers name over UPC, so updating as the user types gives a
  // more accurate search the moment they hit it.
  f.elements.productName.addEventListener('input', () => syncAmazonCheckLink(f.elements.upc.value));
  // v0.15.2: re-render the brand logo preview when the brand field is edited.
  if (f.elements.brand) f.elements.brand.addEventListener('input', syncDialogImagePreview);
  f.elements.bundleSize.addEventListener('input', updateBundlePositionMax);
  // v0.17.4: live-update the bundle-cost helper text as the user types.
  // Both the bundle size and the cost feed into the per-item derivation.
  f.elements.bundleSize.addEventListener('input', syncBundleCostUI);
  f.elements.cost.addEventListener('input', syncBundleCostUI);
  // v0.29.0: reveal/update the "create all N at once" option as the bundle size
  // changes, and toggle the manual position field when it's checked.
  f.elements.bundleSize.addEventListener('input', syncBundleAllOption);
  if (f.elements.bundleCreateAll) f.elements.bundleCreateAll.addEventListener('change', syncBundleAllOption);
  // v0.28.0: reveal/hide the Amazon ASIN field as the store changes, and keep
  // the inline "Open on Amazon" link in sync as the ASIN is typed/pasted.
  if (f.elements.store) f.elements.store.addEventListener('change', syncAsinField);
  if (f.elements.asin) f.elements.asin.addEventListener('input', syncAsinField);

  document.getElementById('btn-scan-upc').addEventListener('click', openScanner);
  // v0.15.1: explicit manual Look up button. Force-fresh fetch (bypasses
  // both L1 and L2 caches) so the user can retry past failures.
  document.getElementById('btn-lookup-upc')?.addEventListener('click', () => {
    const upc = form().elements.upc.value;
    lookupAndOfferUpc(upc, { fromScan: false, forceFresh: true });
  });
  // v0.32.0: ASIN Look up — fills the form from a product already tracked
  // under that ASIN (no free ASIN->product API exists; see lookupAsinAndFill).
  document.getElementById('btn-lookup-asin')?.addEventListener('click', lookupAsinAndFill);
  document.getElementById('scanner-close').addEventListener('click', closeScanner);
  document.getElementById('scanner-cancel').addEventListener('click', closeScanner);
  // Browser Esc-closes dialogs by firing a "close" event — release the camera if that happens
  document.getElementById('scanner-dialog').addEventListener('close', closeScanner);

  // UPC blur → look up; skip if the value is unchanged from a prior lookup
  let lastLookedUpUpc = '';
  // v0.32.0: an Amazon URL or a bare ASIN pasted into the UPC box is a natural
  // mistake — both identify the product, and the UPC field is the one that
  // looks like "the lookup box". Rather than letting it fail an INVALID lookup,
  // move it to the ASIN field and say so. Guarded on there being no digits-only
  // UPC present, so a real UPC is never hijacked.
  f.elements.upc.addEventListener('input', () => {
    const raw = (f.elements.upc.value || '').trim();
    if (!raw || normalizeUpc(raw).length >= 8) return; // looks like a real UPC
    const asin = normalizeAsin(raw);
    if (!asin) return;
    f.elements.upc.value = '';
    if (f.elements.asin) {
      f.elements.asin.value = asin;
      syncAsinField();
      setUpcStatus('That is an Amazon ASIN — moved it to the Amazon ASIN field below.', 'ok');
      setAsinStatus('Press Look up to fill from a product you have tracked with this ASIN.');
    }
  });
  f.elements.upc.addEventListener('blur', () => {
    const code = normalizeUpc(f.elements.upc.value);
    if (!code || code === lastLookedUpUpc) return;
    lastLookedUpUpc = code;
    lookupAndOfferUpc(code, { fromScan: false });
  });
  f.elements.upc.addEventListener('input', () => {
    // If the user is editing, clear the "last looked up" so another blur re-triggers lookup
    if (normalizeUpc(f.elements.upc.value) !== lastLookedUpUpc) {
      setUpcStatus('');
    }
    // v0.9.0: keep the Amazon check link in sync with the current UPC value.
    syncAmazonCheckLink(f.elements.upc.value);
  });

  document.getElementById('upc-match-yes').addEventListener('click', acceptUpcMatch);
  document.getElementById('upc-match-no').addEventListener('click', closeUpcMatchDialog);
  document.getElementById('upc-match-close').addEventListener('click', closeUpcMatchDialog);
  document.getElementById('upc-match-dialog').addEventListener('close', () => { pendingUpcCode = null; });

  document.getElementById('continue-bundle').addEventListener('change', handleContinueBundle);

  for (const [name, kind] of [
    ['productType', 'product type'],
    ['store', 'store'],
    ['buyer', 'buyer'],
    ['cardLast4', 'card']
  ]) {
    const el = f.elements[name];
    el.addEventListener('change', () => {
      if (el.value === ADD_NEW) handleAddNew(el, kind);
    });
  }

  for (const name of ['cost', 'costWithTax']) {
    f.elements[name].addEventListener('blur', formatCostInput);
  }
  // v0.15.3: format size on blur ("5" → "5.0" for oz/lb/etc.).
  f.elements.size?.addEventListener('blur', formatSizeInput);
  // Re-run on unit change too — switching from "count" to "oz" should
  // immediately apply the decimal format if the size is a whole number.
  f.elements.unit?.addEventListener('change', formatSizeInput);

  document.getElementById('products-body').addEventListener('click', e => {
    const editBtn = e.target.closest('.edit-btn');
    const dupBtn = e.target.closest('.duplicate-btn');
    const delBtn = e.target.closest('.delete-btn');
    const nameLink = e.target.closest('.name-link');
    const moreBtn = e.target.closest('.mc-more-btn');
    const notesChip = e.target.closest('.notes-chip');
    const cellChip = e.target.closest('.cell-chip');
    const bundleChip = e.target.closest('.bundle-chip');
    const bundleSibling = e.target.closest('.bundle-sibling');
    const bundleClose = e.target.closest('.bundle-siblings-close');
    const exportBtn = e.target.closest('.export-btn');
    const historyBtn = e.target.closest('.history-btn');
    const shareBtn = e.target.closest('.share-btn');
    const finishBtn = e.target.closest('.finish-btn');
    const startBtn = e.target.closest('.start-btn');
    if (cellChip) {
      addFilter(cellChip.dataset.filterCol, cellChip.dataset.filterVal);
      return;
    }
    if (bundleChip) {
      // Toggle the slide-out: clicking the same row's chip collapses;
      // clicking a different row's chip switches to that row's bundle.
      const rowId = bundleChip.dataset.rowId;
      expandedBundleRow = (expandedBundleRow === rowId) ? null : rowId;
      renderTable();
      return;
    }
    if (bundleClose) {
      expandedBundleRow = null;
      renderTable();
      return;
    }
    if (bundleSibling) {
      openEditDialog(bundleSibling.dataset.id);
      return;
    }
    if (exportBtn) { exportProductPng(exportBtn.dataset.id); return; }
    if (historyBtn) { openPriceHistory(historyBtn.dataset.id); return; }
    if (shareBtn) { openShareDialog(shareBtn.dataset.id); return; }
    if (finishBtn) { openFinishDialog(finishBtn.dataset.id); return; }
    if (startBtn) { openStartDialog(startBtn.dataset.id); return; }
    if (editBtn) openEditDialog(editBtn.dataset.id);
    else if (dupBtn) openDuplicateDialog(dupBtn.dataset.id);
    else if (nameLink) openEditDialog(nameLink.dataset.id);
    else if (delBtn) confirmDelete(delBtn.dataset.id);
    else if (notesChip) {
      // Toggle expansion on the desktop notes chip. Re-renders this row
      // only — cheap — by re-rendering the whole table since we don't
      // track row → tr mapping. For the table sizes we expect (<200) this
      // is fine. Shares expandedCards with mobile so state is consistent.
      const id = notesChip.dataset.id;
      if (expandedCards.has(id)) expandedCards.delete(id);
      else expandedCards.add(id);
      renderTable();
    }
    else if (moreBtn) {
      // Toggle this card's expansion in-place — no full re-render needed.
      const id = moreBtn.dataset.id;
      const card = moreBtn.closest('.mc');
      if (expandedCards.has(id)) {
        expandedCards.delete(id);
        card.classList.remove('mc-expanded');
        moreBtn.textContent = 'Show more';
      } else {
        expandedCards.add(id);
        card.classList.add('mc-expanded');
        moreBtn.textContent = 'Show less';
      }
    }
  });

  // Mobile sort dropdown — encodes "column.dir" in option values.
  const mobileSort = document.getElementById('mobile-sort');
  if (mobileSort) {
    // Sync the dropdown to whatever sortState started at (default startDate.desc),
    // falling back to the first option if no exact match.
    const initial = `${sortState.column}.${sortState.dir}`;
    const match = Array.from(mobileSort.options).find(o => o.value === initial);
    if (match) mobileSort.value = initial;
    mobileSort.addEventListener('change', e => handleMobileSortChange(e.target.value));
  }

  document.querySelectorAll('#products-table thead th[data-sort]').forEach(th => {
    th.addEventListener('click', () => handleHeaderClick(th));
  });

  document.querySelectorAll('.view-tab').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  document.querySelectorAll('.row-filter-tab').forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });
  // Sync the persisted filter onto the DOM (in case localStorage had a non-default value)
  setFilter(currentFilter);

  document.getElementById('btn-reset-filters')?.addEventListener('click', resetFilters);

  // v0.14.0: live search. `input` event fires on every keystroke; filter
  // logic is fast enough for thousands of products without lag.
  const searchInput = document.getElementById('row-search');
  if (searchInput) {
    searchInput.addEventListener('input', e => setSearchQuery(e.target.value));
    searchInput.addEventListener('focus', renderSearchSuggestions);
    searchInput.addEventListener('blur', () => {
      // Delay so a click on a suggestion registers before the dropdown
      // hides (mousedown on a suggestion fires blur on the input first).
      setTimeout(() => {
        const list = document.getElementById('row-search-suggestions');
        if (list && document.activeElement !== searchInput) {
          list.hidden = true;
          searchInput.setAttribute('aria-expanded', 'false');
        }
      }, 150);
    });
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSuggestionFocus(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSuggestionFocus(-1); }
      else if (e.key === 'Enter' && activeSuggestionIndex >= 0) { e.preventDefault(); pickActiveSuggestion(); }
      else if (e.key === 'Escape') {
        e.preventDefault();
        searchInput.value = '';
        setSearchQuery('');
        searchInput.blur();
      }
    });
  }
  document.getElementById('row-search-suggestions')?.addEventListener('click', e => {
    const btn = e.target.closest('.row-search-suggestion');
    if (btn) openSuggestion(btn.dataset.id);
  });

  // v0.7.16: dashboard PNG export buttons
  document.getElementById('btn-export-dashboard')?.addEventListener('click', exportDashboardPng);
  document.getElementById('btn-export-overview')?.addEventListener('click', exportOverviewPng);

  // v0.30.0: time-series chart controls (type + range). One delegated listener
  // on the charts grid covers all three charts' segmented buttons. Only the
  // affected chart re-renders — the other five dashboard charts are untouched.
  document.querySelector('.dash-charts')?.addEventListener('click', e => {
    const btn = e.target.closest('.chart-ctl');
    if (!btn) return;
    const host = btn.closest('.chart-controls');
    const key = host?.dataset.chart;
    if (!key || !TIMESERIES_CHARTS[key]) return;
    const ctl = btn.dataset.ctl;   // 'type' | 'months'
    const val = btn.dataset.val;
    if (!ctl) return;
    const pref = timeseriesPrefs[key] || { ...TIMESERIES_DEFAULTS[key] };
    // months stays numeric except for the 'all' sentinel, so resolveMonthCount
    // and the button's data-val compare cleanly either way.
    pref[ctl] = (ctl === 'months' && val !== 'all') ? Number(val) : val;
    timeseriesPrefs[key] = pref;
    saveTimeseriesPrefs();
    syncTimeSeriesControls();
    renderTimeSeriesChart(key);
  });

  // v0.10.0: reorder reminder clicks → open the product for editing
  document.getElementById('reminders-panel')?.addEventListener('click', e => {
    const item = e.target.closest('.reminder-item');
    if (item) openEditDialog(item.dataset.id);
  });

  // v0.27.1: trend banner click → drill-down modal (or open Edit
  // dialog directly for single-product trends like longestActive).
  // The button is created dynamically in renderTrendsPanel, so we use
  // event delegation on the panel itself.
  document.getElementById('trends-panel')?.addEventListener('click', e => {
    const btn = e.target.closest('#trends-button');
    if (btn && trendInsightCache) openTrendDrillDown(trendInsightCache);
  });

  // v0.25.0: stat tile clicks → drill-down. Count-based tiles switch
  // the table view + apply that filter; amount-based tiles open the
  // stat-detail modal. YTD daily cost stays non-clickable (rendered
  // as a <div class="stat-static"> instead of a button).
  document.getElementById('stats-bar')?.addEventListener('click', e => {
    const tile = e.target.closest('button.stat[data-stat-key]');
    if (!tile) return;
    handleStatClick(tile.dataset.statKey);
  });
  document.getElementById('stat-detail-close')?.addEventListener('click', closeStatDetail);
  // Click a product in the drill-down list → close detail + open edit
  document.getElementById('stat-detail-list')?.addEventListener('click', e => {
    const item = e.target.closest('.stat-detail-item');
    if (!item) return;
    const id = item.dataset.id;
    closeStatDetail();
    if (id) openEditDialog(id);
  });

  // v0.25.2: filter indicator's clear X resets filter to 'all'.
  document.getElementById('filter-indicator-clear')?.addEventListener('click', () => setFilter('all'));

  // v0.25.2: initial sync of stat-selected highlight + filter indicator
  // pill. Runs once on page load so the visual state matches whatever
  // filter is persisted in localStorage (e.g. user reloads on Active).
  applyStatSelectedState();

  // v0.21.0: recall panel handlers. Dismiss × on a card removes that
  // specific recall (persists to localStorage). "Dismiss all" button in
  // the panel header bulk-dismisses everything currently visible.
  document.getElementById('recalls-panel')?.addEventListener('click', e => {
    const dismissAll = e.target.closest('#recalls-dismiss-all');
    if (dismissAll) { dismissAllRecalls(); return; }
    const dismissBtn = e.target.closest('.recall-dismiss');
    if (dismissBtn) { dismissRecall(dismissBtn.dataset.recallId); return; }
  });

  // v0.15.0: favorites view handlers
  document.getElementById('btn-add-favorite')?.addEventListener('click', openAddFavoriteDialog);
  document.getElementById('favorites-grid')?.addEventListener('click', e => {
    const editBtn = e.target.closest('.fav-edit-btn');
    const promoteBtn = e.target.closest('.fav-promote-btn');
    const deleteBtn = e.target.closest('.fav-delete-btn');
    if (editBtn) openEditFavoriteDialog(editBtn.dataset.id);
    else if (promoteBtn) trackFromFavorite(promoteBtn.dataset.id);
    else if (deleteBtn) confirmDeleteFavorite(deleteBtn.dataset.id);
  });
  // Rating star clicks (in the dialog when favorite mode is on)
  document.getElementById('rating-input')?.addEventListener('click', e => {
    const star = e.target.closest('.rating-star');
    if (star) syncRatingDisplay(Number(star.dataset.value) || 0);
    if (e.target.id === 'rating-clear') syncRatingDisplay(0);
  });

  // v0.11.0: share dialog handlers (v0.15.3: + PNG export)
  document.getElementById('share-close')?.addEventListener('click', closeShareDialog);
  document.getElementById('share-copy')?.addEventListener('click', copyShareLink);
  document.getElementById('share-open')?.addEventListener('click', openShareInNewTab);
  document.getElementById('share-png')?.addEventListener('click', () => {
    const dlg = document.getElementById('share-dialog');
    const id = dlg?._productId;
    if (id) exportProductPng(id);
  });

  // v0.14.1: finish dialog handlers
  document.getElementById('finish-close')?.addEventListener('click', closeFinishDialog);
  document.getElementById('finish-cancel')?.addEventListener('click', closeFinishDialog);
  document.getElementById('finish-confirm')?.addEventListener('click', confirmFinish);

  // v0.20.1: Start dialog (inventory → active quick path)
  document.getElementById('start-close')?.addEventListener('click', closeStartDialog);
  document.getElementById('start-cancel')?.addEventListener('click', closeStartDialog);
  document.getElementById('start-confirm')?.addEventListener('click', confirmStart);
  document.getElementById('start-pick')?.addEventListener('change', changeStartPick); // v0.37.0
  document.getElementById('start-date')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); confirmStart(); }
  });
  document.getElementById('finish-date')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); confirmFinish(); }
  });

  // v0.26.0: Help (?) button → open the welcome/about modal. Same
  // modal that auto-shows once on first sign-in.
  document.getElementById('btn-help')?.addEventListener('click', openWelcome);
  document.getElementById('welcome-close')?.addEventListener('click', closeWelcome);
  document.getElementById('welcome-dismiss')?.addEventListener('click', closeWelcome);

  // v0.16.0: settings dialog (email reminder opt-in) handlers
  document.getElementById('btn-settings')?.addEventListener('click', openSettingsDialog);
  document.getElementById('settings-close')?.addEventListener('click', closeSettingsDialog);
  document.getElementById('settings-cancel')?.addEventListener('click', closeSettingsDialog);
  document.getElementById('settings-save')?.addEventListener('click', handleSettingsSave);
  // v0.18.2: backfill brand + product-image data for older products that
  // pre-date the UPC auto-capture of those fields.
  document.getElementById('settings-backfill-btn')?.addEventListener('click', handleBackfillBrandImages);

  // v0.8.0: price history dialog close handlers
  document.getElementById('price-history-close')?.addEventListener('click', closePriceHistory);
  document.getElementById('price-history-done')?.addEventListener('click', closePriceHistory);
  document.getElementById('price-history-dialog')?.addEventListener('close', () => {
    if (priceHistoryChart) {
      try { priceHistoryChart.destroy(); } catch {}
      priceHistoryChart = null;
    }
  });

  // v0.7.17: activity log controls
  document.getElementById('activity-pagesize')?.addEventListener('change', e => {
    const v = Number(e.target.value);
    if ([25, 50, 100, 150].includes(v)) {
      activityPageSize = v;
      try { localStorage.setItem('usage.activityPageSize.v1', String(v)); } catch {}
      saveUiPrefsField('activityPageSize', v); // v0.27.0
      renderActivity();
    }
  });
  document.getElementById('btn-clear-activity')?.addEventListener('click', async () => {
    if (!currentUser) return;
    if (!confirm('Clear all activity entries from your account? This cannot be undone and affects every device you sign in with.')) return;
    const btn = document.getElementById('btn-clear-activity');
    if (btn) btn.disabled = true;
    try {
      const snap = await getDocs(activityColl());
      const deletes = [];
      snap.forEach(d => deletes.push(deleteDoc(doc(db, 'users', currentUser.uid, 'activity', d.id))));
      await Promise.all(deletes);
      activityEntries = [];
      renderActivity();
      toast('Activity log cleared');
    } catch (e) {
      toast('Clear failed: ' + e.message);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  // Click-through to product on activity rows
  document.getElementById('activity-list')?.addEventListener('click', e => {
    const link = e.target.closest('.activity-name-link');
    if (link) openEditDialog(link.dataset.id);
  });

  // v0.7.10: active filter chips bar — clicking a chip removes that filter,
  // clicking "Clear all" wipes all chip filters at once.
  document.getElementById('active-filter-bar')?.addEventListener('click', e => {
    const clearAll = e.target.closest('#filter-chip-clear-all');
    if (clearAll) { clearChipFilters(); return; }
    const chip = e.target.closest('.filter-chip');
    if (chip) removeFilter(chip.dataset.clearCol);
  });

  // v0.12.0: currency selector. Populate with supported codes, sync to
  // persisted user choice, wire change handler that re-renders everything
  // monetary (which is most things).
  populateCurrencySelect();
  applyCurrencySymbol();
  const currencySel = document.getElementById('currency-select');
  if (currencySel) {
    currencySel.addEventListener('change', () => {
      const next = currencySel.value;
      if (!SUPPORTED_CURRENCIES.some(c => c.code === next)) return;
      userCurrency = next;
      try { localStorage.setItem(CURRENCY_KEY, next); } catch {}
      saveUiPrefsField('currency', next); // v0.27.0
      _moneyFormatters = { code: '', coarse: null, fine: null }; // invalidate
      applyCurrencySymbol();
      render();
      toast(`Currency set to ${next}`);
    });
  }

  // Pre-tax display toggle. Sync DOM to persisted state, then wire change.
  const preTaxToggle = document.getElementById('pretax-toggle');
  if (preTaxToggle) {
    preTaxToggle.checked = preTaxMode;
    applyPreTaxMode();
    preTaxToggle.addEventListener('change', () => {
      preTaxMode = preTaxToggle.checked;
      try { localStorage.setItem(PRETAX_KEY, preTaxMode ? '1' : '0'); } catch {}
      saveUiPrefsField('preTaxMode', preTaxMode); // v0.27.0
      applyPreTaxMode();
      render();
      toast(preTaxMode ? 'Showing pre-tax prices' : 'Showing prices with tax');
    });
  }

  // v0.17.0: density toggle. CSS-only via body class — render() is not
  // needed since no data changes; the rules just re-style the existing
  // table cells.
  const densitySelect = document.getElementById('density-select');
  if (densitySelect) {
    densitySelect.value = densityMode;
    applyDensityMode();
    densitySelect.addEventListener('change', () => {
      densityMode = densitySelect.value === 'compact' ? 'compact' : 'comfortable';
      try { localStorage.setItem(DENSITY_KEY, densityMode); } catch {}
      saveUiPrefsField('density', densityMode); // v0.27.0
      applyDensityMode();
    });
  }

  // v0.17.0: column visibility dropdown. Per-column checkboxes; persists
  // to localStorage. The rows are rendered up-front and re-rendered when
  // the user clicks "Show all" or "Reset" so the checked states stay in
  // sync with the source-of-truth state object.
  applyColumnVisibility();
  renderColumnsMenu();
  const columnsBtn = document.getElementById('btn-columns');
  const columnsMenu = document.getElementById('columns-menu');
  if (columnsBtn && columnsMenu) {
    columnsBtn.addEventListener('click', e => {
      e.stopPropagation();
      const wasOpen = columnsMenu.classList.contains('open');
      // Close sibling dropdowns first.
      document.getElementById('export-menu')?.classList.remove('open');
      document.getElementById('import-menu')?.classList.remove('open');
      columnsMenu.classList.toggle('open', !wasOpen);
      columnsBtn.setAttribute('aria-expanded', String(!wasOpen));
    });
    // Close on outside click — mirrors the pattern used by Import/Export menus.
    document.addEventListener('click', e => {
      if (!columnsMenu.contains(e.target) && e.target !== columnsBtn) {
        columnsMenu.classList.remove('open');
        columnsBtn.setAttribute('aria-expanded', 'false');
      }
    });
    // Per-checkbox change.
    columnsMenu.addEventListener('change', e => {
      const cb = e.target.closest('input[type="checkbox"][data-col-key]');
      if (!cb) return;
      const key = cb.dataset.colKey;
      columnVisibility[key] = !!cb.checked;
      saveColumnVisibility();
      applyColumnVisibility();
    });
    // Show-all / Reset action buttons inside the dropdown footer.
    document.getElementById('columns-show-all')?.addEventListener('click', () => {
      for (const col of TOGGLEABLE_COLUMNS) columnVisibility[col.key] = true;
      saveColumnVisibility();
      applyColumnVisibility();
      renderColumnsMenu();
    });
    document.getElementById('columns-reset')?.addEventListener('click', () => {
      // Reset = same as Show all for now; if we ever introduce a
      // recommended default subset (e.g. hide UPC and Duration on
      // narrow screens), this is the place to apply it.
      for (const col of TOGGLEABLE_COLUMNS) columnVisibility[col.key] = true;
      try { localStorage.removeItem(COLUMNS_KEY); } catch {}
      applyColumnVisibility();
      renderColumnsMenu();
      toast('Columns reset to default');
    });
  }

  const exportBtn = document.getElementById('btn-export');
  const exportMenu = document.getElementById('export-menu');
  exportBtn.addEventListener('click', e => {
    e.stopPropagation();
    exportMenu.classList.toggle('open');
    document.getElementById('import-menu')?.classList.remove('open');
  });
  document.addEventListener('click', () => exportMenu.classList.remove('open'));
  exportMenu.addEventListener('click', e => {
    const btn = e.target.closest('button[data-export]');
    if (!btn) return;
    if (btn.dataset.export === 'json') exportJSON();
    if (btn.dataset.export === 'csv') exportCSV();
    exportMenu.classList.remove('open');
  });

  const fileInput = document.getElementById('file-import');
  const importBtn = document.getElementById('btn-import');
  const importMenu = document.getElementById('import-menu');
  importBtn.addEventListener('click', e => {
    e.stopPropagation();
    importMenu.classList.toggle('open');
    // close the sibling Export menu if it's open
    document.getElementById('export-menu')?.classList.remove('open');
  });
  document.addEventListener('click', () => importMenu.classList.remove('open'));
  importMenu.addEventListener('click', e => {
    const btn = e.target.closest('button[data-import]');
    if (!btn) return;
    if (btn.dataset.import === 'file') fileInput.click();
    if (btn.dataset.import === 'template-csv') downloadCSVTemplate();
    if (btn.dataset.import === 'template-json') downloadJSONTemplate();
    importMenu.classList.remove('open');
  });
  fileInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) handleImportFile(file);
    e.target.value = '';
  });

  // v0.22.0: short-circuit Firebase Auth in demo mode. Demo bypasses the
  // sign-in gate entirely and runs off in-memory DEMO_PRODUCTS.
  if (isDemoMode) {
    enterDemoMode();
    return;
  }

  // Auth state listener — drives everything
  onAuthStateChanged(auth, async user => {
    currentUser = user;
    if (user) {
      showSignedIn(user);
      subscribeData(user.uid);
      await offerLegacyMigration(user.uid);
      // v0.26.0: first-time onboarding. Auto-open the welcome modal on
      // a user's very first sign-in. v0.26.1: the seen-state lives in
      // Firestore under /users/{uid}/meta/welcomeSeen, so signing in on
      // a new device after dismissing it elsewhere doesn't re-trigger.
      // Fire-and-forget — we don't block the rest of the sign-in flow
      // on this Firestore read.
      loadWelcomeSeen(user.uid).then(seen => {
        if (!seen) setTimeout(openWelcome, 700);
      }).catch(() => {});

      // v0.27.0: pull cross-device viewing preferences from Firestore and
      // apply them. preTaxMode / density / columns / currency / activity
      // page-size / changelogLastSeen all live in /users/{uid}/meta/uiPrefs.
      // First-time users get their current localStorage values seeded to
      // the cloud. Async + fire-and-forget — same reasoning as above.
      loadAndApplyUiPrefs(user.uid).catch(() => {});

      // v0.35.0: one-shot read of the drafts subcollection, the same shape as
      // the activity log. Drafts only ever change from the tab being typed in,
      // so there is nothing for a listener to catch.
      loadDrafts(user.uid).catch(() => {});
    } else {
      showSignedOut();
      unsubscribeData();
      products = [];
      customTypesCache = [];
      drafts = [];            // v0.35.0 - never show one user's drafts to the next
      renderDraftsButton();
      render();
    }
  });
});
