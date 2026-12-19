# Community board

Community board lets a signed-in user create a post with title and body, edit an existing owned post, verify persistence on re-entry, and delete the post so it disappears from the list.

## Sub-features

- `board-create` creates a new post via `/board/community/posts/new` and renders its title and body on the detail screen.
- `board-edit-persist` updates post #1's title and keeps the updated title on a fresh visit.
- `board-delete` deletes the owned post and returns to `/board/community` without it.

## How to get to it (user POV)

- Sign in, open the `커뮤니티` tab, and tap write/new post (`/board/community/posts/new` or `whiskynavi-e2e://board/community/posts/new`).
- Open an owned post (`/board/community/posts/1`) and choose edit or `게시글 삭제`.

## Driving it with Playwright / Maestro

Preconditions:

- Isolated fixture is healthy at `http://127.0.0.1:8787/health`.
- User is signed in as `rn@example.test`.

- **Web Preview edit & delete journey.** Run `npm run test:e2e:web -- e2e/web/journeys.spec.ts -g "post edit persists"`. Signs in to `/board/community/posts/1/edit`, fills `제목` with `수정한 위스키 이야기`, clicks `저장`, re-logs in to `/board/community/posts/1` to verify persistence, accepts the confirmation dialog on `게시글 삭제`, and verifies redirect to `/board/community` with 0 matches for the deleted title.
- **Native Maestro post creation.** Run `maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/04-board-write.yaml`. Signs in via `helpers/login.yaml`, opens `whiskynavi-e2e://board/community/posts/new`, fills `field-title` (`Mobile E2E Post`) and `field-content` (`Native editor regression content`), taps `저장`, and asserts both strings appear.
- **Proof.** Playwright writes `artifacts/e2e-summary.json` and `artifacts/runs/<UUID>.json`; Maestro reports pass in JUnit XML / `artifacts/native-summary.json`.

## Gotchas

- On native small screens, call `hideKeyboard` after typing into `field-title` and `field-content` before scrolling to the next field or `저장`.
- Web delete triggers a browser `confirm` dialog; register `page.on("dialog", d => d.accept())` before clicking `게시글 삭제`.
