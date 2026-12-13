# Gadget Catalog session handoff

Updated December 13, 2026 (Europe/Berlin).

## Working preferences

- User is a senior engineer (15+ years). Keep changes minimal and explanations concise.
- Prefers compact, modern, minimal styling using existing Fomantic/Semantic UI React components.
- Avoid excessive tests, abstractions, dependencies, and unnecessary comments.
- Use readable four-space indentation; expand long JSX props, input attribute objects, and nested conditionals. Login was reformatted accordingly. Forgot password must be a text link opening the modal, not a styled button.
- Current visual preference: consistent, compact, modern styling without decorative clutter (user called it "visual AI slop"). Shared navy header/footer, blue-gray page background, restrained teal accents, light content surfaces, subtle shadows. No gradients or bouncing hover effects. Earlier white-footer preference was superseded.
- Header/footer must stay the same container width as the body. Navbar must have one solid background, including logo and active links; active underline is teal. Footer includes compact technology icons (details below).
- Pagination half-page dimming fix: global loader in `core/server/index.html` now has Fomantic's `page` class (fixed to viewport). `setLoading` uses flex/none, a nonnegative request counter, and a missing-element guard instead of replacing inline style strings. Previously absolute positioning caused partial overlay when scrolled down.
- Refresh filter fix: PublicLayoutRoute now redirects to the complete `location.state.from` location, not only its pathname, preserving query filters/page/hash across session restoration/login. PrivateLayoutRoute uses absolute `/login` and saves the original location.
- Preserve existing work. Do not commit/push unless requested again.

## Current state

- Workspace: `D:\Work\Repositories\gadget-catalog`, PowerShell; user also uses Git Bash.
- Current branch: `master`; latest commit `46b8fc3 Update circleci config file`.
- Earlier requested master/release sync completed: release merge `62aaf15` was pushed.
- **Current UI/backend work is uncommitted and was staged by the time of this handoff.** Preserve the index; inspect `git status`, `git diff`, and `git diff --cached` before editing. This session did not commit or push.
- Navbar now has Dashboard and Items on the left, My profile and Logout on the right. Dedicated Brands/Categories pages and their navbar links were removed; `/brands` and `/categories` redirect to `/` for old bookmarks. API routes remain.
- Dashboard charts must remain on separate full-width rows (`Grid.Column width={16}`). Do not put charts side by side again.
- Shared CSS variables cover surface borders/radii/shadows, text/muted text, accent/hover colors, control radius, and navy chrome. Buttons throughout the app now share corners and restrained primary/secondary styling. Shadows were softened; decorative page-header stripes and auth/settings top borders removed. Dark mode was discussed but **not implemented**.
- Latest work expands styling to all forms/modals/auth screens: consistent rounded inputs, visible labels, right-aligned form actions, modal close icons/headers/footers, scrolling item-modal body, and a 280px rich editor. Auth screens now have one white card, simple social buttons, and inline request feedback. Brand/category/item/auth submissions await requests, keep loading states, and preserve failed input. Item uploads no longer mutate Formik values or drop zero prices; creating an item no longer copies stale detail-page state. TextInput uses Formik useField/React useId for associated labels and accessible validation; DropdownInput sets touched/error state without nested form fields.

## Uncommitted UI changes

- `src/modules/core/client/app.component.css`: removed redundant media queries/deep card overrides; added shared collection headers, compact item/gallery styles, chart/settings panels, responsive navbar. Uses teal accents and subtle borders.
- `core/client/components/FieldInputs.js`: Semantic UI error Labels instead of custom validation CSS.
- `core/client/components/footer.component.js`: navy compact identity/link row plus a "Built with" row. Technologies sorted alphabetically: Express, Jest, MongoDB, Passport, React, Redux, Webpack. Local SVGs under `public/images/technology/`; Simple Icons except Express, which uses Devicon's familiar "ex" mark. Asset README records sources. Express label is intentional. GitHub, bug, and balance-scale icons accompany the footer links.
- Footer contrast fixes: list has `inverted`; explicit `.site-footer .footer-links.ui.link.list > a.item` state selectors override Fomantic's dark hover/active colors. Icons use `.site-footer .footer-links.ui.list > a.item > i.icon` to beat Fomantic's linked-list icon selector. Less-specific selectors previously failed. Links turn white on hover/focus/active; icons remain light.
- Login/register/reset-password components: Semantic UI Grid and shared `.auth-panel` width.
- `item/client/components/item.component.js`: compact responsive detail layout; thumbnail gallery; price/metadata; small edit/delete/photo actions; retained DOMPurify. Fetch effect depends on item ID.
- `item/client/item.reducer.js`: photo update/delete responses now update `assets`, not the nonexistent `files` property; preserves populated details.
- `item/client/components/items.component.js`: consistent photo cards with category/price/date, lazy image loading, compact toolbar, filter chips, Semantic UI Pagination. Fixed relative reset navigation, stale filter labels, missing lookup handling; removing filters preserves other URL filters.
- `brand/client/BrandPanel.js` and `category/client/components/CategoryPanel.js`: matching compact dashboard panels, side by side on tablet/desktop and stacked on mobile. Each has a 15rem scroll area, alphabetical entries with initial badges/item counts, live substring search and up to six Semantic UI Search suggestions. Selecting a suggestion filters the list; clicking a row opens `/items?brandId=...` or `/items?categoryId=...`.
- Panels retain add/edit modals: brand edits require ownership; category add/edit requires `isAdmin`. Brand reducer updates names immutably. Category reducer now handles create/update fulfillment so list/chart/summary update immediately, preserving populated item arrays. Dedicated `brands.component.js` and `categories.component.js` are deleted.
- `core/client/components/Navbar.js`: shorter links, subtle active styling, accessible logout; horizontal at all widths with scrolling on narrow screens.
- Profile/ChangePassword/ManageOauth: separate settings panels, identity/role header, asynchronous password submission with feedback; social-only accounts get explanatory text instead of password form.
- Broken `/oauth/*` Connect links removed: backend intentionally does not auto-link matching emails. Connected-provider controls show status; UI disables disconnecting the last sign-in method. This is a UI guard, not new backend enforcement.
- Dashboard/ItemChart/CategoryChart: minimal panels, quieter bars/tooltips, better empty states and chart cleanup. User preferred the original pie theme: restored full pie, default Highcharts colors and visible labels (not donut/custom palette). User then requested more breathing room: pie height is 480px with 24px chart spacing. Yearly chart height is 300px. Default year range matches dropdown (`2021-2030`). Charts remain full-width in separate rows.
- Dashboard summary: Total items, Most collected brand, Largest category. Entire populated brand/category summary cards link to filtered items; Total items links to all items. Below this, `SpendingInsights.js` shows Total spent, Average item price, and Most expensive item with a detail link. Spending is **separate per currency**, includes zero prices, excludes missing/negative prices, and represents recorded purchase prices for the signed-in user's existing items (no exchange conversion or historical deleted-item spending).
- New authenticated `GET /api/items/spending-insights` route is declared before `/api/items/:id`. Server aggregation matches `createdBy: req.user._id` even for admins, then groups valid prices by currency with sum/average/count and highest-priced item. Does not rely on the paginated item-list response. Two API tests added in `tests/item.routes.spec.js`.
- Category chart double-render fix: both chart and panel previously fetched categories. Chart no longer fetches; CategoryPanel owns the dashboard fetch. Chart uses refs, creates once when data exists, uses `series[0].setData(data, true, false)` for updates, and destroys only on unmount. This avoids repeating the initial pie animation when fresh categories replace cached Redux data. Do not reintroduce a second fetch in the chart.
- Item-card hover fix: Fomantic applies both `translateY(-3px)` and `border: none` on hover. Override both with `transform: none` and an explicit **1px solid border**, not merely border-color; removing the border previously changed available text width and rewrapped titles (reported on PNY GeForce RTX 5070Ti). Only subtle border/shadow changes remain.
- Latest item-card appearance: **two tones requested by user**. Photo area stays white to blend with white-background product images; text area is `#f2f5f7` with a thin divider and rounded bottom corners. Detail image area also white. Do not apply blending filters to the photos.
- Modal polish: brand/category/item forms accept `onClose`; Close is in the same `.form-actions` row as Reset and Add/Save. Separate redundant modal footer rows removed. Filter Close also moved into its form action row. Modal headers are softly tinted, close icon is inside the header, action area tinted. Forms disable their Close while submitting. Item modals retain scrolling content. Forgot-password modal already had inline Cancel/Send and a success Done footer.
- Item Delete and photo Remove buttons are red. Their Button.Groups no longer use group-level `basic`; non-destructive sibling buttons individually use `basic` so red destructive buttons are visible.
- Responsive fixes: item metadata table uses fixed layout and wraps long names/payees to prevent phone/tablet overflow; item cards switch to one per row at <=480px. Larger responsive grids and horizontal navbar scrolling retained. Shared button styles include visible keyboard focus and reduced-motion handling. Item toolbar and password form now use consistent action spacing/order.
- Final consistency pass: mobile modal action margins/padding now match Fomantic's 1rem mobile content padding (previous 1.5rem negative margins could overflow); mobile Modal.Description extra padding removed for consistency with directly embedded forms. Basic button keyboard-focus appearance matches hover. Directory search focus/results use shared accent, radius, and shadow. Long spending-item links wrap; summary cards use singular "item" when appropriate. Removed unused table/extra-content CSS from deleted Brands/Categories pages. 404 screen now has concise heading/subheading and the shared teal "Go to dashboard" action.

Paths abbreviated above are under `src/modules/` unless stated otherwise.

## Already committed backend/tooling work

- React 19 / Redux Toolkit frontend, Express 5 / Mongoose 8 backend; Jest/Supertest API integration tests.
- Node `26.15.0`, Yarn `4.11.0`; package engines `^26.15.0`. No `.node-version` file by user preference.
- Node 26 and Corepack installed under fnm. Corepack is installed separately for CI.
- GitHub Actions `.github/workflows/node.js.yml` pins Node 26.15.0.
- CircleCI `.circleci/config.yml` uses **official `node:26.15.0`**, not `cimg/node:26.15.0` (that tag did not exist). Uses npm global Corepack installation without sudo.
- CircleCI checkout SSH error was external authentication. Recommended GitHub App pipeline (HTTPS checkout) over OAuth deploy-key checkout. Actual migration not performed here.
- Removed unused Faker/Hooks ESLint plugin; moved cookie-signature to devDependencies. Kept Redux because React Redux/promise middleware require its peer dependency.
- Removed unused `server/lib/app.js`. `server.js` owns startup.
- Webpack defines only public reCAPTCHA/TinyCloud client keys, not all environment variables; resolves previous NODE_ENV conflict.
- XSS: server sanitizes decoded item HTML using sanitize-html; browser uses DOMPurify.
- Password recovery: trusted `APP_URL`, hashed expiring tokens, atomic single use, password validation, JWT authVersion invalidation after reset.
- OAuth: state validation with scoped cookie-session; identify accounts by provider ID, reject automatic email linking; verified Google email required.
- Item read queries use `.lean()` and preserve JSON ID fields. Yearly counts use aggregation with existing local timezone/date bounds. Item indexes: `{createdBy:1,purchaseDate:-1}` and `{purchaseDate:-1}`; index scans verified on test DB.

## Testing/configuration

- Last full suite: **60 tests passed on Node 26.15.0**, before current UI redesigns.
- Latest item API suite: **15 tests passed**, including mixed-currency spending, zero/missing prices, ownership isolation, highest item, and authentication. This was a targeted run, not a fresh full-suite result.
- Development Webpack builds and targeted ESLint passed throughout the session, including the category chart fix and recent footer link-state changes. Existing React-version ESLint and stale browser-data warnings remain. Latest bug/license icon addition had targeted ESLint/whitespace checks only; tiny follow-ups were not all rebuilt individually.
- Browser checks now succeeded using installed local headless Chrome with sandbox escalation. Temporary scripts server-rendered real components with **sample Redux data**, then loaded actual CSS and Highcharts configs. Checked dashboard, items, item details, profile, login/register/reset, and item form at 320/375/768/1024/1440px. Found/fixed long metadata overflow and cramped small-phone cards; after fixes no page-wide overflow in those fixtures. A later shared-style pass checked 320/768/1440px and confirmed item-card dimensions remain stable on forced hover.
- Browser scope limits: these were static fixture/layout checks, **not authenticated live-app end-to-end tests, modal interaction tests, or real form submissions**. Some fixture icon fonts were unavailable. Separate Chrome computed-style check verified GitHub icon color is `rgb(226, 237, 242)`. Footer hover contrast fix was checked through CSS specificity/build, not another interactive browser test. Temporary scripts were removed; fixture HTML/screenshots may remain under `%TEMP%/catalog-responsive-*`.
- Auth login/register/reset markup was smoke-checked through React server rendering, including label/input association. Edit/create form rendering uses a mocked toast module because iziToast requires a browser. This is not a browser interaction or submit test.
- A direct reducer check confirmed image actions replace assets without mutating state or losing populated brand details.
- Direct frozen-state checks confirmed brand edits and category add/edits preserve item arrays without mutating state.
- Latest final-review verification: targeted ESLint and development Webpack build passed. Local Chrome checked a rendered BrandForm in modal markup plus the current Footer at 320/375/768/1440px: no page/action overflow, form action buttons aligned, footer links white and icons light in forced hover/focus-visible/active states. This supersedes the earlier lack of browser state verification for the footer. Static layout/style fixture check only, not a live-app submission test. Temporary `.ui-review.cjs` was removed. Existing staged changes were left staged; final-review edits were not staged by the agent.
- Tests use real MongoDB `gadget-catalog-test`, fresh admin/domain fixtures per test, cleanup afterward. reCAPTCHA/email are mocked.
- `jest/test-database.js` refuses access unless NODE_ENV=test and actual DB name contains test. Checked before connecting and before destructive cleanup. Driver parses DB name; test in credentials/host/query alone does not qualify.
- Fixed Jest APP_URL `https://catalog.example.com` is intentional: emails are mocked, links not visited. Local/production APP_URL is separately read from runtime environment.
- Local `.env`: `APP_URL=http://localhost:<PORT>`; deployment requires real HTTPS APP_URL. Never print real secrets.

## Commands

```bash
fnm use 26.15.0
corepack yarn start
corepack yarn test
corepack yarn webpack:production
```

PowerShell may block yarn.ps1: use `yarn.cmd`/`corepack.cmd`. If node isn't on PATH:

```powershell
$env:PATH = "$env:APPDATA/fnm/node-versions/v26.15.0/installation;$env:PATH"
$env:NODE_ENV = 'development'
node node_modules/webpack-cli/bin/cli.js --stats errors-warnings
```

Do not run `yarn production` merely to verify a build: it starts PM2 too. On master `public/bundles` is untracked/ignored; release previously tracked generated bundles. Check before building on other branches. Existing production bundle-size and browser-data warnings remain.

## Possible follow-ups (not yet requested/implemented)

- User may request further visual refinements; keep shared styling consistent.
- Dark-mode switch is only a future intention. No toggle/theme persistence or complete dark palette was implemented.
- Latest non-code discussion: recommended product name "Crucial T500 PCIe Gen4 NVMe M.2 SSD". No stored item was renamed.
- Some security review findings remain outside the completed high-priority fixes: rate limiting, broader input schemas, upload privacy/type checks, CSRF, general cookie settings, logout/session revocation, fail-closed role checks. Do not describe the app as fully audited.
- Existing Semantic UI React beta declares React compatibility only through 18, while app uses 19; peer warnings persist. No UI-library migration authorized.
- CI files lack a local MongoDB service; if cloud tests cannot connect, inspect CI-provided DB configuration rather than using an application DB.
