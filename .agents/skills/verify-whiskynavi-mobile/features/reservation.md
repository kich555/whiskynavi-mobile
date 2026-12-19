# Reservation

Reservation lets a signed-in member open an active single-cask reservation notice, pick a pickup venue, submit a reservation, and confirm the screen switches to the edit/manage state.

## Sub-features

- `reservation-detail` displays the active reservation notice `싱글캐스크 예약`.
- `reservation-pickup-select` opens `픽업 업장 선택` and selects a venue matching `테스트 픽업 매장.*`.
- `reservation-submit` submits `예약 신청` and transitions to `예약 정보 수정`.

## How to get to it (user POV)

- Sign in and open the `예약` tab, then select `싱글캐스크 예약` (`/reservation/1` or `whiskynavi-e2e://reservation/1`).

## Driving it with Playwright / Maestro

Preconditions:

- Isolated fixture is healthy at `http://127.0.0.1:8787/health` with seeded reservation notice ID `1` (`싱글캐스크 예약`, open window `2020-01-01` to `2099-12-31`).
- User is signed in as `rn@example.test`.

- **Web Preview reservation smoke.** Run `npm run test:e2e:smoke -- --grep "reservation uses"`. Drives the reservation flow against the isolated fixture and asserts state transitions with zero errors.
- **Native Maestro reservation flow.** Run `maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/06-reservation.yaml`. Signs in via `helpers/login.yaml`, opens `whiskynavi-e2e://reservation/1`, asserts `싱글캐스크 예약`, scrolls to and taps `픽업 업장 선택`, taps `테스트 픽업 매장.*`, scrolls to and taps `예약 신청`, and asserts `예약 정보 수정`.
- **Proof.** Playwright writes `artifacts/e2e-summary.json` and `artifacts/runs/<UUID>.json`; Maestro reports pass in JUnit XML / `artifacts/native-summary.json`.

## Gotchas

- On native, switching away from the `예약` tab while signed out must not leave a login sheet covering other tabs (covered separately by `e2e/maestro/11-guest-tab-focus.yaml`).
- Always scroll down to `픽업 업장 선택` and `예약 신청` on narrow screens before tapping.
