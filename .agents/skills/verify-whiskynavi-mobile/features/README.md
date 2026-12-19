# `whiskynavi-mobile` verification map

Maintained source for verifying user-facing behavior of `whiskynavi-mobile`. Read this index before driving the app, then follow the matching feature file.

## Baseline preconditions

- Isolated fixture API (`node e2e/fixtures/server.mjs`) is healthy at `http://127.0.0.1:8787/health` returning `{"environment":"isolated-fixture"}`.
- No other E2E run holds `.e2e-run.lock`.
- For **Native iOS/Android**: `npm run test:e2e:doctor -- ios` (or `android`) reports `"ready": true` and `com.whiskynavi.mobile.e2e` is built from the current checkout.
- For **Web Preview**: `http://127.0.0.1:19006` serves the current `.e2e-dist` bundle via `node scripts/web-e2e.mjs` (or Playwright's `webServer`).
- Seeded fixture data provides bottle `네이비 싱글캐스크 12`, product `위스키 테이스팅 글라스` (15,000원 + 배송비 3,000원 = 총 18,000원), reservation `싱글캐스크 예약`, and test member `rn@example.test` / `mobile-e2e-123` (`모바일테스터`).

## Driving conventions

- Start each feature from a clean fixture session (`POST /__test/reset` or Maestro `helpers/reset.js`).
- Prefer accessible roles, exact Korean UI labels, and explicit `testID`s (`field-email`, `field-password`, `action-sign-in`, `field-title`, `field-content`) over coordinates.
- Keep native verification and web preview verification clearly labeled in every report.
- Never delete `artifacts/` during cleanup.

## Proof and skip reporting

- Record the surface (`ios-maestro`, `android-maestro`, or `web-playwright`), feature ID, command executed, and artifact paths under `artifacts/`.
- For mutations (profile edit, cart add/remove, post create/edit/delete, reservation submit), verify persistence from a second view or after re-login.
- If a precondition is missing (for example `maestro: false` in `doctor -- ios`), report the exact doctor output and unmet precondition; do not report a skipped native check as passed via web preview.

## Feature entry contract

Each feature file starts with an H1 title and one-paragraph user-facing summary, followed by four H2 sections:
1. `Sub-features`
2. `How to get to it (user POV)`
3. `Driving it with <harness>`
4. `Gotchas`

## Features

- [Archive browse and detail](./archive.md) — bottle list, search, detail view, and tasting notes.
- [Auth and profile](./auth-profile.md) — protected route gate, credentials sign-in, nickname persistence, and logout.
- [Cart and checkout entry](./cart-checkout.md) — product detail, add to cart, quote total, checkout form entry, and removal persistence.
- [Community board](./community-board.md) — post creation, editing, persistence, and deletion.
- [Reservation](./reservation.md) — pickup location selection and reservation submission.
