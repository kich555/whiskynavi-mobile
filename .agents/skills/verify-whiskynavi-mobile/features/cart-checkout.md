# Cart and checkout entry

Shopping lets a guest or signed-in user inspect a general item, add it to the cart, see the server-quoted total, proceed to the delivery order form, or remove the item and keep an empty cart across reloads.

## Sub-features

- `cart-add` adds `위스키 테이스팅 글라스` from `/general-items/1` and shows `총 18,000원`.
- `cart-checkout-entry` transitions from cart via `주문서 작성` to `배송 주문서`.
- `cart-remove-persist` removes the item via `장바구니에서 삭제`, shows `장바구니가 비어 있습니다.`, and stays empty after reload.

## How to get to it (user POV)

- Browse shopping / general items and open `위스키 테이스팅 글라스` (`/general-items/1` or `whiskynavi-e2e://general-items/1`).
- Tap `장바구니 담기`, then either `주문서 작성` or `장바구니에서 삭제`.

## Driving it with Playwright / Maestro

Preconditions:

- Isolated fixture is healthy at `http://127.0.0.1:8787/health` with seeded product ID `1` (`위스키 테이스팅 글라스`, `15,000원`).

- **Web Preview add & remove persistence.** Run `npm run test:e2e:web -- e2e/web/journeys.spec.ts -g "cart removal survives reload"`. Opens `/general-items/1`, clicks `장바구니 담기`, asserts `총 18,000원`, clicks `장바구니에서 삭제`, asserts `장바구니가 비어 있습니다.`, reloads the page, and asserts the empty state persists.
- **Native Maestro cart & checkout entry.** Run `maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/03-cart.yaml`. Opens `whiskynavi-e2e://general-items/1`, scrolls to and taps `장바구니 담기`, asserts `장바구니` and `위스키 테이스팅 글라스`, scrolls to and taps `주문서 작성`, and asserts `배송 주문서`.
- **Proof.** Native writes `artifacts/checkout.png`; Playwright writes `artifacts/e2e-summary.json` and `artifacts/runs/<UUID>.json`.

## Gotchas

- `장바구니 담기` and `주문서 작성` can sit below the viewport on 320px–390px screens; scroll before tapping on native.
- Actual PG / Toss / card app handoff is outside the synthetic fixture scope; checkout verification stops at the order form and client/callback validation boundary.
