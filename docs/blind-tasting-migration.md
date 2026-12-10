# 회원용 블라인드 테이스팅 RN 이식

## 구현

- Expo Router 회원 라우트 6개: `/blind-tasting`, `/blind-tasting/notices/[noticeId]`, `/blind-tasting/me`, `/blind-tasting/me/[applicationId]`, `/blind-tasting/me/[applicationId]/reviews/[allocationId]`, `/blind-tasting/notices/[noticeId]/results`.
- 앱 메뉴와 마이페이지 진입점. 관리자 및 웹 프로토타입은 제외.
- 기존 RequireAuth, Screen(안전영역/키보드 회피), Sheet, Field, Action, SurfaceLink, RichContent, 색/폰트 토큰을 재사용. 새로운 의존성 없음.
- 회차 상태 필터/10개 페이지, 신청 배송지, 참여 제한, 본인 신청 확인, 배송/샘플, 취소 사유, 사고 접수.
- 4개 리뷰 섹션, 0–100점 소수점 첫째 자리, 총평 필수, 선택 섹션, 47개 로컬 아이콘, 검색 가능한 하단 시트, @ 추천과 Enter/탭 선택.
- 웹과 같은 `json-v0` / `whiskynavi-review-v1` 데이터. 다른 양식은 덮어쓰지 않음.
- 웹의 DOM 편집기는 이식하지 않음. 모바일 커뮤니티와 같은 native multiline 입력 방식. 모바일 텍스트 문단과 정확히 일치하는 HTML만 본문 편집을 허용한다. 그 외 웹 HTML·이미지·서식은 읽기 전용으로 원문을 보존하며 점수/플레이버는 수정할 수 있다. 웹 WYSIWYG 서식 도구와 새 이미지 업로드는 포함하지 않는다.
- 임시저장, 제출 확인, 제출 후 잠금, 작성 게이트, expectedVersion 충돌 및 명시적 최신본 불러오기, 미저장 뒤로가기 확인.
- 읽기 결과는 기존 QueryClient와 계정 변경 시 캐시 초기화 사용. 실패한 조회를 빈 리뷰로 취급하지 않음(own review 404만 신규).
- 공개 상태 확인 이후에만 정체/결과 API 조회. 참여 화면에 비공개 보틀 정보를 가져오지 않음.

## API 연결

기존 생성 API를 수정하지 않는다. btMemberNotices / Notice / Apply / Applications / Restrictions / Allocations / Shipments / Cancel / Incident / OwnReview / SaveReview / SubmitReview / Results / RevealedSamples를 사용한다. 신청·신고·제출에 Idempotency-Key, 취소·저장·제출에 expectedVersion을 전달한다. 최종 소유권·제한·상태 검증은 서버 책임이며 클라이언트 확인은 UX 보조다.

## 이전 사본 검증 (2026-11-08)

작업 위치는 `/tmp/navi-mobile-blind-tasting` 사본이다. 원본 모바일 저장소는 이 세션의 허용된 쓰기 범위 밖이라 변경하지 못했다.

- 전체 Vitest: 25파일, 220테스트 통과. 새 도메인/소유권 테스트 22개 및 라우트 6개 반영.
- TypeScript: 통과.
- ESLint: 통과.
- Expo iOS/Android/web 번들 export 및 fixture 주소/자격증명 제외 검사 통과. 네이티브 실행 검증을 의미하지 않음.
- Playwright 회원 회귀 5개 작성·실행 시도. 브라우저 실행 시 macOS MachPortRendezvousServer Permission denied(1100)로 모두 차단. 테스트 본문은 실행되지 않았으며 통과 기록이 아님.
- 사본에는 .git이 없어 기존 리포터의 git rev-parse HEAD도 실패. 리포터를 변경하거나 검증 가드를 완화하지 않음.
- 실제 QA API 변경, GitHub Actions 실행, EAS 유료 빌드/배포 없음.
- iOS/Android 실기기 키보드, IME 조합 중 자동완성, 하단 시트·제스처·접근성 화면 검증은 아직 미완료.

## 원본 저장소 병합 (2026-11-08)

- `apply.py --check`: 71개 파일 해시 일치. 같은 도구의 `--apply`로 모두 적용.
- 기존 미커밋·미추적 파일 11개의 내용을 적용 전 별도로 저장하고 해시 비교. `brand.tsx`의 블라인드 테이스팅 메뉴 한 줄 추가 외에는 모두 동일하다. 커뮤니티·칼럼·디자인 변경을 초기화하지 않았다.
- 리뷰 추가 수정: HTML/이미지/서식의 평문 변환 방지, rich HTML에 @멘션이 있어도 원문 표시, Enter 자동완성의 웹 IME 조합 확인과 실제 커서 복원, 시트 검색의 6개 제한 제거.
- `usePreventRemove`의 SDK 58 동작(브라우저 unload 보호 포함)을 확인했다. 샘플 목록 버튼을 replace 이동으로 바꿔 미저장 이탈 확인을 적용했다. 배경 재조회 실패 시 편집 폼을 언마운트하지 않는다.
- 충돌 상태를 비동기 작업 오류와 분리하여 최신본 불러오기 확인을 취소해도 충돌 잠금이 유지된다. 다른 곳에서 제출한 최신 리뷰는 재불러온 뒤 잠근다. 알려지지 않은 신청 상태에서는 쓰기를 허용하지 않는다.
- 기존 `useTask`의 동기 ref 잠금, expectedVersion, Idempotency-Key, 소유권 선조회 및 공개 전 결과 API 차단을 유지했다.

### 검증 범위와 제한

모든 브라우저/API 변경 테스트는 loopback fixture 또는 명시적 Playwright 응답으로 격리한다. 실제 QA·운영 데이터 변경, GitHub Actions, EAS 클라우드 빌드, 커밋·푸시·배포는 실행하지 않았다. 샌드박스의 loopback listen 제한은 권한 확장으로 해결했고 Chromium이 실제 테스트 본문을 실행했다.

네이티브 doctor를 샌드박스 밖에서도 확인했지만 Maestro, Java runtime, Android SDK/adb/emulator, 전체 Xcode 및 부팅된 iOS simulator가 없다. 선택된 Xcode 경로는 `/Library/Developer/CommandLineTools`이다. 따라서 번들 생성은 확인할 수 있지만 iOS/Android 실행·실기기 IME·키보드·제스처·VoiceOver/TalkBack은 미검증이다. 웹 합성 IME 이벤트 테스트는 실제 한국어 키보드 검증을 대체하지 않는다.

웹의 임의 서식 본문 편집 및 새 이미지 업로드는 제공하지 않는다. 원문 유실을 막기 위해 해당 본문은 웹에서 편집하도록 안내한다.


### 원본 검증 결과

| 검사 | 결과 |
| --- | --- |
| `npm run lint` | 통과 |
| `npm run typecheck` | 통과 |
| `npm test` | 25파일, 223개 통과. fixture-isolation은 로컬 포트 권한을 확장해 실행 |
| `npm run test:e2e -- full blind-tasting.spec.ts` | 17/17 통과, 재시도 없음, 실행 중 소스·테스트 변경 없음 |
| 관련 확장 E2E | 258개 실행, 247개 통과 / 11개 실패. 전체 성공 아님 |
| 라우트 회귀 (확장 E2E에 포함) | 72개 중 71개 통과. 블라인드 테이스팅 6/6 통과, `/stories` 실패 |
| `npm run build:bundles` | iOS/Android/web export 및 production fixture 제외 검사 통과 |
| Android/iOS native doctor | 두 플랫폼 모두 실행 전제 미충족; 네이티브 실행하지 못함 |

블라인드 테이스팅 17개는 인증, 본인 샘플, 배송 전 잠금, 저장/제출 버전, 공개 전 결과 차단, 플레이버 표시, rich HTML/이미지 보존, 409 충돌 취소/재불러오기, 제출 잠금, 미저장 이탈·unload, IME 합성 Enter·중간 커서, 신청, 취소, 사고 신고, 연속 저장 중복 방지, 320/430px 시트 및 편집기 검증을 포함한다. 시트 체크 상태가 웹 접근성 트리에 전달되지 않던 문제는 `aria-checked`로 수정했으며 동일 테스트가 통과했다. 320/430px 스크린샷에서 레이아웃도 확인했다.

확장 실행 명령: `npm run test:e2e -- full blind-tasting.spec.ts routes.spec.ts navigation.spec.ts community-regression.spec.ts mobile.spec.ts`. Playwright 파일명 필터 때문에 `account-navigation.spec.ts`도 포함되었다. 이 실행의 실패는 다음과 같으며, 해당 기존 테스트를 수정·제외하지 않았다. 기존 미커밋 작업과 관련된 별도 원인 확정/수정은 남겨 두었다.

- news: pinned preview is capped and complete notices paginate
- community: pinned preview is capped and complete notices paginate
- home keeps arrivals usable when banners fail and retries only the failed section
- home retains banners and navigation when arrivals fail
- community and news switch within the community destination
- community story tab retains search and reader history at 320px
- community story tab retains search and reader history at 390px
- community story tab retains search and reader history at 430px
- community story tab retains search and reader history at 844px
- board filters exclude notice-only types and preserve selection after notices
- route: /stories

주요 관찰: 공지 더 보기 후 마지막 행 미표시(2), 홈 배너 중복 텍스트 locator(2), 커뮤니티 위치 assertion(1), 칼럼 분류 `aria-selected` 미표시(4), 게시판 필터 상태 attribute 불일치(1), 칼럼 라우트의 기대 텍스트(1). 이는 이번 이관의 수정 대상 밖에 있다. 병합 이전 상태에서 동일 실행을 재현하지 않았으므로 모든 실패가 기존부터 있었다고 확정하지 않는다.

### 검증 산출물

- 최종 기능 실행: `artifacts/runs/ead54cd9-cbea-470d-b276-cb1759d2cacf.json`
- 확장 회귀 실행: `artifacts/runs/4700e4f8-4fa0-4d4a-b1cf-9636029c1449.json`
- 확장 실패의 JSON/JUnit/스크린샷/trace 보존: `artifacts/blind-tasting-migration-regression/`
- 최종 화면: `artifacts/blind-tasting-editor-320.png`, `artifacts/blind-tasting-editor-430.png`, `artifacts/blind-tasting-sheet-320.png`, `artifacts/blind-tasting-sheet-430.png`
- 참고 API: [Expo SDK 58 Router](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [React Native TextInput](https://reactnative.dev/docs/textinput), [View aria-checked](https://reactnative.dev/docs/view#aria-checked).

### 반영 파일 목록 (71개)

`assets/blind-tasting/flavors/`: WebP 47개와 manifest 1개. 나머지 파일:

- `docs/blind-tasting-migration.md`
- `e2e/fixtures/blind-tasting.mjs`
- `e2e/fixtures/server.mjs`
- `e2e/route-cases.json`
- `e2e/web/blind-tasting.spec.ts`
- `route-migration.json`
- `src/app/(main)/blind-tasting/index.tsx`
- `src/app/(main)/blind-tasting/me/[applicationId]/index.tsx`
- `src/app/(main)/blind-tasting/me/[applicationId]/reviews/[allocationId].tsx`
- `src/app/(main)/blind-tasting/me/index.tsx`
- `src/app/(main)/blind-tasting/notices/[noticeId]/index.tsx`
- `src/app/(main)/blind-tasting/notices/[noticeId]/results.tsx`
- `src/components/native/brand.tsx`
- `src/features/account/screens.tsx`
- `src/features/blind-tasting/assets.ts`
- `src/features/blind-tasting/data.ts`
- `src/features/blind-tasting/flavor-mentions.ts`
- `src/features/blind-tasting/model.ts`
- `src/features/blind-tasting/policy.ts`
- `src/features/blind-tasting/review-ui.tsx`
- `src/features/blind-tasting/screens.tsx`
- `tests/blind-tasting-data.test.ts`
- `tests/blind-tasting.test.ts`
