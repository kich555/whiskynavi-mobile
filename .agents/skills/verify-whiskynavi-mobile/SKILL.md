---
name: verify-whiskynavi-mobile
description: "Drive and verify the whiskynavi-mobile Expo/React Native app (native iOS/Android via Maestro + isolated fixture, and mobile web preview via Playwright) the way a user does, capturing real screenshots and run reports. Reach for this skill whenever proving a UI change, route, auth/cart/reservation/community flow, or E2E regression in whiskynavi-mobile."
---

# Verify `whiskynavi-mobile`

This skill drives `whiskynavi-mobile` against its isolated local memory fixture (`http://127.0.0.1:8787`) so verification never touches production/QA accounts, real payments, or NICE identity verification.

Two surfaces exist — **never report a web preview pass as native iOS/Android verification**:

1. **Native mobile (primary):** iOS Simulator (`npm run test:e2e:ios`) or Android Emulator (`npm run test:e2e:android`) driven by Maestro (`e2e/maestro/01-*.yaml` … `18-*.yaml`, covering archive, auth/profile/account CRUD, community full CRUD, reservation CRUD, cart/checkout/guest-order/ticket/smart-order channels, and content/auxiliary routes) against E2E release build `com.whiskynavi.mobile.e2e`. For live QA API verification against real QA backend/accounts (with prod-host fail-closed guard), run `npm run test:e2e:ios:qa` or `npm run test:e2e:android:qa` (`e2e/maestro/qa-live-smoke.yaml`, `e2e/maestro/qa-live-crud.yaml`).
2. **Mobile web preview (fast browser harness):** Chromium at iPhone 13 viewport (`http://127.0.0.1:19006`) driven by Playwright (`e2e/web/*.spec.ts`) against the same `http://127.0.0.1:8787` fixture.

Read [`features/README.md`](./features/README.md) before driving a feature.

## Launch

### Isolation contract

- Only one E2E run may own this checkout at a time (`.e2e-run.lock/owner.json`).
- Ports `8787` (fixture API) and `19006` (web preview) must be free before launch; runners refuse to reuse an already-running server.
- Existing Metro dev servers do not need to be stopped.
- All fixture state lives in memory and disappears when `e2e/fixtures/server.mjs` exits.

### Option A — Native iOS Simulator (Maestro)

Requires macOS with full Xcode, a booted iOS simulator, Java, and `maestro` on `PATH`.

```sh
npm run test:e2e:ios                          # All 18 fixture Maestro flows
npm run test:e2e:ios:qa                       # Live QA API smoke + CRUD flows (qa-live-*.yaml)
npm run test:e2e:ios -- --flow 01-archive     # Single flow (reuses cached .app if unchanged)
npm run test:e2e:ios -- --build-only          # Build/cache iOS simulator .app only
```

`scripts/native-e2e.mjs ios` acquires `.e2e-run.lock`, verifies the booted simulator and port `8787`, starts `node e2e/fixtures/server.mjs` (ready when `GET http://127.0.0.1:8787/health` returns `{"environment":"isolated-fixture"}`), caches the Release simulator bundle at `artifacts/native-build/ios-e2e.app` (`ios-stamp.json`, rebuilt only when inputs change), installs `com.whiskynavi.mobile.e2e` via `xcrun simctl install booted`, runs the selected Maestro flows, writes reports, and tears down the fixture server and lock.

For Android Emulator (API 35+ running, `adb` + `maestro` on `PATH`):

```sh
npm run test:e2e:android                      # All 18 fixture Maestro flows
npm run test:e2e:android:qa                   # Live QA API smoke + CRUD flows (qa-live-*.yaml)
npm run test:e2e:android -- --flow 01-archive # Single flow (reuses cached APK if unchanged)
```

### Option B — Mobile Web Preview (Playwright)

Managed launch (recommended — Playwright starts and tears down both `8787` and `19006` automatically):

```sh
npm run test:e2e:smoke          # Fast smoke across auth, archive, cart, board, reservation, network guard
npm run test:e2e:routes         # All registered routes + callback boundaries
npm run test:e2e:web            # Full browser regression (retries: 0, failOnFlakyTests: true)
```

Manual launch for interactive or single-feature proof scripts:

```sh
# Terminal 1: isolated fixture API (ready when /health returns environment=isolated-fixture)
node e2e/fixtures/server.mjs

# Terminal 2: cached or freshly exported E2E web bundle served on 127.0.0.1:19006
node scripts/web-e2e.mjs
```

Wait until both checks pass:

```sh
curl -sf http://127.0.0.1:8787/health | grep -q '"isolated-fixture"'
curl -sfI http://127.0.0.1:19006/ | head -n 1
```

## Doctor

Run before driving any surface:

```sh
# Native iOS toolchain + booted simulator + maestro check
npm run test:e2e:doctor -- ios

# Native Android toolchain + running emulator + maestro check
npm run test:e2e:doctor -- android

# Maestro YAML syntax/schema validation (does NOT execute Maestro)
npm run test:e2e:validate
```

For a manually launched web preview stack, verify ownership and health before driving:

```sh
# 1. No stale lock from a crashed run
test ! -d .e2e-run.lock || cat .e2e-run.lock/owner.json
# 2. Fixture API is the isolated fixture (never production/QA)
curl -sf http://127.0.0.1:8787/health
# 3. Web preview responds with 200 OK
curl -sf -o /dev/null -w "%{http_code}\n" http://127.0.0.1:19006/
```

If `doctor -- ios` reports `"maestro": false`, install Maestro CLI (`https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli`) before attempting `test:e2e:ios`. Do not substitute a web pass for a blocked native check.

## Drive

### Native (Maestro)

Run a single flow against an already-installed `com.whiskynavi.mobile.e2e` and running `127.0.0.1:8787` fixture:

```sh
maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/01-archive.yaml
```

Stable handles used across flows:
- Deep links: `whiskynavi-e2e://archive`, `whiskynavi-e2e://sign-in`, `whiskynavi-e2e://my-page`, `whiskynavi-e2e://general-items/1`, `whiskynavi-e2e://board/community/posts/new`, `whiskynavi-e2e://reservation/1`
- Test IDs: `field-email`, `field-password`, `action-sign-in`, `field-title`, `field-content`
- Seeded credentials: `rn@example.test` / `mobile-e2e-123` (never production credentials)

### Web Preview (Playwright)

Run a targeted spec or test by title:

```sh
npm run test:e2e:web -- e2e/web/journeys.spec.ts -g "cart removal survives reload"
```

Prefer Playwright accessible roles (`getByRole('textbox', { name: '...', exact: true })`, `getByRole('button', { name: '...', exact: true })`) and visible Korean UI labels over CSS classes or coordinates.

Each Playwright test creates an isolated fixture session (`POST /__test/reset` or per-test session ID) and blocks every non-loopback origin + service workers.

## Evidence

Proof artifacts live under `artifacts/` (gitignored; preserved across cleanup):

- **Playwright runs:** `artifacts/e2e-summary.json`, `artifacts/runs/<UUID>.json`, `artifacts/playwright.json`, `artifacts/playwright.xml`, and failure traces/screenshots under `artifacts/playwright/`.
- **Native Maestro runs:** `artifacts/native-summary.json`, Maestro JUnit XML, and flow screenshots (`artifacts/archive-detail.png`, `artifacts/account.png`, `artifacts/account-profile.png`, `artifacts/checkout.png`).
- **Ad-hoc / feature-map proof runs:** save under `artifacts/verify/<feature-id>/` (e.g. `artifacts/verify/archive/before.png`, `after.png`, `result.json`).

Proof standards:
- Exercise the real user path (UI tap/click/input, not internal setters).
- Capture both the action and the resulting state (and for mutations, re-read after navigation or re-login).
- Verify zero console/page errors and zero unexpected fixture API calls.
- Never claim native iOS/Android verification from a Playwright web preview run.

## Cleanup

- Managed runners (`npm run test:e2e:*`) automatically stop child processes, remove `.e2e-run.lock`, and tear down the fixture server.
- For manual launches, stop **only the PIDs you started** (`kill <fixture_pid> <web_pid>`). Never `pkill node` or kill Metro.
- Confirm `.e2e-run.lock` is removed only if its `owner.json` PID is dead.
- **Never delete `artifacts/` during cleanup** — proof artifacts must survive teardown.
- After native E2E, restore the normal non-E2E native project config before regular development if needed: `npx expo prebuild --platform ios` (or `android`).

## Helpers

All helpers are existing repo scripts — invoke them directly:

| Helper | Command |
|---|---|
| Environment doctor | `npm run test:e2e:doctor -- ios` / `npm run test:e2e:doctor -- android` |
| Maestro YAML validator | `npm run test:e2e:validate` |
| Isolated fixture server | `node e2e/fixtures/server.mjs` (health: `GET http://127.0.0.1:8787/health`, seed: `POST /__test/seed-account`, `POST /__test/reset`) |
| E2E web preview server | `node scripts/web-e2e.mjs` (or `--build-only`) |
| Browser E2E runner | `npm run test:e2e:smoke` / `routes` / `web` / `stability` / `coverage` |
| Native E2E runner | `npm run test:e2e:ios` / `npm run test:e2e:android` |
