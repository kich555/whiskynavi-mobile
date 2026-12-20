# Archive browse and detail

Archive lets a user browse whisky bottles, search or filter the catalog, open an independent detail screen, and read the bottle's tasting notes.

## Sub-features

- `archive-list` renders the seeded bottle list including `네이비 싱글캐스크 12`.
- `archive-detail` navigates from the bottle card to `위스키 상세` and displays `테이스팅 노트` and description text.
- `archive-search` filters bottles by query and handles empty results cleanly.

## How to get to it (user POV)

- Open the `아카이브` tab/menu from the app shell.
- Open the archive route directly (`/archive` on web preview, `whiskynavi-e2e://archive` on native).

## Driving it with Playwright / Maestro

Preconditions:

- Isolated fixture is healthy at `http://127.0.0.1:8787/health`.
- Surface is ready (`127.0.0.1:19006` for web preview, or booted simulator + `maestro` for native).

- **Open archive (Web Preview).** Run `npm run test:e2e:smoke -- --grep "archive search"`. Playwright visits `/archive`, exercises search, and checks rendered bottle results with zero console/network errors.
- **Open archive & detail (Native Maestro).** Run `maestro test -e APP_ID=com.whiskynavi.mobile.e2e e2e/maestro/01-archive.yaml`. Opens `whiskynavi-e2e://archive`, verifies `아카이브`, taps `네이비 싱글캐스크 12`, verifies `위스키 상세`, scrolls to `테이스팅 노트` and `꿀과 바닐라, 긴 여운의 테스트 위스키입니다.`.
- **Proof.** Native writes `artifacts/archive-detail.png`; Playwright writes `artifacts/e2e-summary.json` and `artifacts/runs/<UUID>.json` (or `artifacts/verify/archive/` for manual screenshot capture).

## Gotchas

- Tasting notes sit below the fold on mobile viewports; scroll down (`scrollUntilVisible`) before asserting `테이스팅 노트`.
- Fixture bottle description is HTML (`<p>꿀과 바닐라, 긴 여운의 테스트 위스키입니다.</p>`) rendered as plain text — assert the rendered text, not raw HTML.
