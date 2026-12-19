# Auth and profile

Authentication protects member-only routes, signs in with email and password, displays member account data, persists nickname edits across sessions, and clears access on logout.

## Sub-features

- `auth-gate` redirects or prompts `로그인이 필요합니다` when an unauthenticated user opens protected `/my-page/*` routes.
- `auth-signin` signs in `rn@example.test` / `mobile-e2e-123` and lands on an authenticated screen.
- `profile-edit-persist` updates the nickname and preserves it on a fresh sign-in.
- `auth-logout` clears session state so `/my-page/inquiries` shows `로그인이 필요합니다`.

## How to get to it (user POV)

- Open `/sign-in` (or `whiskynavi-e2e://sign-in`) or tap a protected route such as `/my-page` while signed out.
- From `/my-page`, open `내 정보 수정` (`/my-page/profile`).

## Driving it with Playwright / Maestro

Preconditions:

- Isolated fixture is healthy at `http://127.0.0.1:8787/health`.
- Test credentials `rn@example.test` / `mobile-e2e-123` exist in the reset fixture state.

- **Web Preview full auth & profile journey.** Run `npm run test:e2e:web -- e2e/web/journeys.spec.ts -g "profile nickname survives reload"`. Signs in, updates `닉네임` to `새닉네임`, clicks `닉네임 저장`, asserts `변경사항을 저장했습니다.`, returns via `마이페이지로 돌아가기` and asserts `새닉네임님`, re-logs in to confirm persisted value, clicks `로그아웃`, and verifies `/my-page/inquiries` displays `로그인이 필요합니다`.
- **Native Maestro auth & profile.** Run `maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/02-auth-profile.yaml` (and `05-auth-gate.yaml`). Uses `field-email`, `field-password`, `action-sign-in`, verifies `메뉴 열기`, opens `whiskynavi-e2e://my-page`, asserts `모바일테스터님` and `rn@example.test`, then opens `내 정보 수정` and asserts `닉네임`.
- **Proof.** Native writes `artifacts/account.png` and `artifacts/account-profile.png`; Playwright writes `artifacts/e2e-summary.json` and `artifacts/runs/<UUID>.json`.

## Gotchas

- On web preview, auth tokens live in memory, so a full document reload logs out. Verify persistence by signing in again rather than assuming reload keeps a web session.
- On native E2E builds, cold start intentionally clears test keychain entries so personal simulator keychains are not wiped.
- Do not assert login completion using the app logo (it also appears on the sign-in screen); assert a post-login element such as `메뉴 열기` or `모바일테스터님`.
