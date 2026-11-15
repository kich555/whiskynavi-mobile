# 커뮤니티 E2E 점검 — 2026-11-01

이번 변경 범위: 칼럼 목록, 소식·커뮤니티 분류, 공지 분리, InfiniteList 빈 상태.

| 흐름 | 기존/추가 검증 |
| --- | --- |
| 탭 이동·검색 유지·상세 복귀 | navigation.spec.ts: 320/390/430/844px |
| 검색어 지우기·분류 초기화·검색 결과 없음 | navigation.spec.ts |
| 공지 전용 분류 제외·공지에서 돌아와 검색 유지 | navigation.spec.ts |
| 로딩 Fragment 경고 | navigation.spec.ts + 모든 E2E의 console 검사 |
| 공지 미리보기 오류·재시도 중 게시글 유지 | community-regression.spec.ts: 소식/커뮤니티 각 1개 |
| 고정 공지 3개 제한·전체 공지 페이지네이션·요청 조건 분리 | community-regression.spec.ts: 각 1개 |
| POST/공통 분류 포함·공지 전용 제외·검색/분류 API 파라미터 | community-regression.spec.ts: 각 1개 |
| 이미지와 본문 폭·좌측 정렬·화면 넘침 | community-regression.spec.ts: 320/390/430px |
| 이미지 실패 후 제목·상세 링크 | community-regression.spec.ts: 1개 |
| 공지 없음·게시글 실패/재시도·공지 목록 복귀 | community-regression.spec.ts: 각 1개 |
| 일반 글 페이지네이션·추가 조회 실패·본문/댓글·글 작성 | mobile.spec.ts의 기존 회귀 테스트 |

신규 회귀 파일은 12개 테스트. navigation.spec.ts와 함께 25개가 수집된다.
테스트 수집 성공은 실행 성공을 의미하지 않는다.

## 실행

관련 범위:

```sh
npm run test:e2e:coverage -- e2e/web/navigation.spec.ts e2e/web/community-regression.spec.ts
```

전체 회귀 및 소스 커버리지:

```sh
npm run test:e2e:coverage
```

실행 시 fixture 서버의 127.0.0.1:8787 바인딩이 EPERM으로 차단됐다.
따라서 이번 변경의 실행 커버리지와 통과율은 측정되지 않았다. 이 실행에서 생성된 0/66 경로 값은 서버 시작 실패 결과이며, 미작성 테스트 비율을 뜻하지 않는다.
이 커버리지는 Chromium에서 실행한 RN 웹 미리보기 기준이며 iOS/Android 네이티브 검증과 별개다.
