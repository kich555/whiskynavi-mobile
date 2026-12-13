---
name: "WHISKYNAVI Amber Cellar"
description: "Monochrome Noir × Caramel Amber dark editorial design system and full mobile screen architecture for WHISKYNAVI's independent whisky archive, commerce, and community app."
---

## Overview

**WHISKYNAVI Amber Cellar** is a collector-grade dark editorial design system built for whisky enthusiasts browsing rare independent bottlings on mobile (Expo SDK 58 / React Native / Expo Router — iOS, Android, Web). It trades cluttered multi-row chrome and boxed-in product cards for pure **Monochrome Noir** neutral graphite surfaces (`#131313` / `#1B1B1B`), warm **Caramel Amber** (`#D98A3C`) accents, and specimen-style bottle cards that let label artwork and key tasting specs (distillery, ABV, release price) breathe.

- **Brand Personality:** Refined, knowledgeable, tactile, and unhurried.
- **Target Audience:** Whisky collectors, independent-bottling enthusiasts, business pickup partners, and tasting-room regulars browsing on mobile.
- **Design Style:** Dark Editorial Gallery with Soft Tactile Pill controls — tonal surface layering without heavy borders, generous negative space, and crisp tabular spec typography.
- **Theme Polarity:** Dark mode by default (`dark:` tokens on `<html class="dark">`).

## Colors

The light palette keeps a warm parchment editorial tone (`#FFF8F4` / `#8E4F00`), while the finalized dark palette pairs **Monochrome Noir** neutral charcoal surfaces (`#131313` / `#1B1B1B`) with **Caramel Amber** (`#D98A3C`) primary and **Champagne Gold** (`#E6C896`) secondary accents.

- **Primary (Dark):** Caramel amber (`#D98A3C`) for active navigation states, selected series pills, and distillery specs, paired with deep espresso (`#1E1002`) `on-primary` text.
- **Secondary (Dark):** Warm champagne gold (`#E6C896`) for series badges and subtle collector highlights.
- **Surface Tiers (Dark):** Pure neutral graphite steps outward from `surface` (`#131313`) to `surface-container-low` (`#1B1B1B`), `surface-container` (`#1F1F1F`), `surface-container-high` (`#2A2A2A`), and `surface-container-highest` (`#35353B`), avoiding muddy brown undertones or pure `#000000`.
- **Semantic Status Mapping:** Commerce sale badges (`판매중` positive / `품절·판매 종료·판매 대기` muted), Reservation statuses (`예약 대기 중` pending / `진행 중` active / `예약신청완료` applied / `종료` closed), Account `StatusPill` (`neutral` / `positive` / `warning` / `danger`), and Smart Order 19+ legal notice.

```yaml
colors:
  light:
    primary: "#8E4F00"
    on-primary: "#FFFFFF"
    primary-container: "#D98A3C"
    on-primary-container: "#502A00"
    secondary: "#745A29"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFDB9D"
    on-secondary-container: "#795E2C"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    background: "#FFF8F4"
    on-background: "#1E1B18"
    surface: "#FFF8F4"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAF2ED"
    surface-container: "#F4ECE7"
    surface-container-high: "#EEE7E1"
    surface-container-highest: "#E9E1DC"
    on-surface: "#1E1B18"
    on-surface-variant: "#534438"
    outline: "#867466"
    outline-variant: "#D8C3B2"
  dark:
    primary: "#D98A3C"
    on-primary: "#1E1002"
    primary-container: "#A86114"
    on-primary-container: "#FFF7ED"
    secondary: "#E6C896"
    on-secondary: "#2B1F09"
    secondary-container: "#523F1A"
    on-secondary-container: "#F7DFB8"
    error: "#FFB4AB"
    on-error: "#690005"
    background: "#131313"
    on-background: "#E2E2E2"
    surface: "#131313"
    surface-container-lowest: "#0E0E0E"
    surface-container-low: "#1B1B1B"
    surface-container: "#1F1F1F"
    surface-container-high: "#2A2A2A"
    surface-container-highest: "#35353B"
    on-surface: "#E2E2E2"
    on-surface-variant: "#C6C6C6"
    outline: "#919191"
    outline-variant: "#474747"
```

## Typography

**Playfair Display** anchors the brand wordmark and editorial display headings with classic bottle-label authority. **Noto Sans KR** (bundled in-app as static `NaviSans` 400/500/700 derived from Pretendard JP Variable; preserve `assets/fonts/LICENSE-Pretendard.txt`) handles all Korean UI copy, bottle titles, and navigation labels with clean legibility at small mobile sizes. **Red Hat Mono** renders ABV percentages, vintage years, and tabular prices.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 21px
    letterSpacing: -0.15px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first **Fluid Grid** (`390px` viewport, `maxWidth: 760px` container, `sm = 375px` responsive breakpoint) with `16px` horizontal page margins and a `12px`–`16px` 2-column gallery gutter. The spacing scale is anchored to a `4px` base step so card internals (`8px` / `12px`) stay tighter than section and grid gutters (`16px` / `24px`).

- **Responsive Reflow:** Collapse 2-column grids (Home new arrivals, Archive, Store, Reservations) and side-by-side CTA rows into 1 column when `width < 375px` or system `fontScale > 1.3`.
- **Touch Targets:** Minimum `44×44pt` on icons/dots, `48pt` on standard controls/chips/inputs, `52pt` on primary buttons and top section tabs, `60pt` on grouped account/FAQ rows.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  section: 40px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** rather than heavy drop shadows or harsh white-bordered boxes. Product cards sit on `surface-container-low` (`#1B1B1B`) against the `surface` (`#131313`) canvas, with zero inner artwork borders. Interactive floating bars (bottom navigation dock, iOS `NativeTabs` / Liquid Glass controls) use `surface-container-high` (`#2A2A2A`) with a subtle `1px` `outline-variant` (`#474747`) hairline at low opacity for clean separation over scrolled cards. Modal `Sheet` panels step down to `surface-container-lowest` (`#0E0E0E`) over a `#00000088` scrim; `ImageLightbox` uses `#000000EF`.

## Shapes

Soft Tactile Pill language with iOS continuous corners (`borderCurve: "continuous"`): `16px` (`rounded-lg`) on product specimen cards and account panels, `12px` (`rounded-md`) on inner artwork thumbnails and search/compact containers, `24px`–`28px` on bottom sheets, and `9999px` (`rounded-full`) on filter chips, segmented switches, and the bottom navigation dock.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, tactile, and respect system `ReduceMotion`. Filter chip selection and tab switches respond in `120ms`; bottom `Sheet` drag-to-dismiss (synced panel `translateY` + dim opacity) and `AnimatedDisclosure` accordions open in `220ms`–`240ms` and close in `180ms`; `BrandProductCarousel` shifts in `260ms`; `HomeBanner` auto-advances every `5000ms` (paused on touch, inactive app, reduced motion, or screen reader).

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Knowledgeable, concise, collector-focused Korean without filler labels.
- **Content Economy:** Omit redundant prefixes like `권장소매가` or repeated series names inside card titles when a series badge already identifies the release. Present Distillery + ABV in a single scannable mono line, concise bottle title (max 2 lines), and tabular KRW price.
- **Formatting:** Prices use comma-separated integers with `원` (`495,000원`); ABV uses one decimal place (`53.9%`); distillery names remain in uppercase Latin (`ROYAL BRACKLA`, `BURNSIDE`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`

### Full App Shared Primitives (React Native Mapping)
- **Navigation Chrome:** `BrandHeader` (`src/components/native/brand.tsx`: logo + cart + full-screen menu drawer), 5-tab bottom dock (`NativeTabs` on iOS/Android, floating pill dock on Web), `SectionTabs` (`src/components/native/section-tabs.tsx`: nested horizontal top tabs with active indicator).
- **Controls & Forms:** `Action` (primary / secondary / compact), `Field` (label + input + trailing toggle/search + inline error), `FilterChip`, `ChoiceRow` / `Toggle`, `Quantity` stepper, `SeriesPickerButton`, `ComposeButton` FAB (`src/features/board/compose-button.tsx`).
- **Content Cards & States:** `BottleCard`, `ProductCard` + `SaleBadge`, `ReservationCard` + `StatusBadge` + `ReservationTimer`, `FeedRow` (community/news), `StoryCard` (column), `HistoryCard` + `AccountSection` + `StatusPill`, `EmptyState` (product / reservation / inquiry), `Skeleton` (10 layout-matched variants, [docs/mobile-loading.md](docs/mobile-loading.md)), `LoginNotice`, `Sheet` (Reanimated drag-to-dismiss), `AnimatedDisclosure` (accordion), `ImageLightbox`.

## Navigation & Screen Architecture

### 5 Primary Bottom Tabs
| Bottom Tab | Default Route | Top Section Tabs | Core Purpose |
| --- | --- | --- | --- |
| **홈** | `/` | None (`BrandHeader`) | Full-bleed hero banner, `NEW ARRIVALS` (8 latest bottles), 2×2 shortcuts, featured YouTube video, brand footer |
| **아카이브** | `/brand` | `브랜드` (`/brand`) · `아카이브` (`/archive`) | 4 house brand showcases & 3D series carousel; full bottle archive with search, filters, and sort |
| **스토어** | `/reservation` | `예약` (`/reservation`) · `상품` (`/shop`) | Bottle reservation notices & applications; General / Ticket / Smart Order commerce channels |
| **커뮤니티** | `/board/news` | `소식` (`/board/news`) · `커뮤니티` (`/board/community`) · `칼럼` (`/stories`) | Whisky news & member community feed with pinned notice strip + FAB; long-form editorial columns |
| **마이** | `/my-page` | None (`BrandHeader`) | Profile & real membership summary, 3 history shortcuts, account management, customer support |

### Screen-by-Screen Blueprints (Current Product Scope)
1. **홈 (`/`):** `BrandHeader` → Full-viewport infinite-loop `HomeBanner` (dot indicators only, extends behind bottom tab bar) → `NEW ARRIVALS` 2-col bottle grid + `전체 제품 보기` CTA → 2×2 quick links (`OUR BRANDS`, `ARCHIVE`, `RESERVATION`, `COMMUNITY`) → Lazy `16:9` `HomeVideo` (YouTube) → Brand footer (`회사소개`, `커뮤니티`, `이용약관`).
2. **브랜드 (`/brand`):** No decorative page hero. First viewport 2×2 brand logo grid (`위스키내비`, `더 위스키테일즈`, `트레일앤테일`, `투게더 인 스피릿`, tap scrolls to section) → 4 full-bleed brand sections (background art + brand title/subtitle/description + `SeriesPickerButton` → `Sheet` + 3D perspective `BrandProductCarousel` + archive link).
3. **아카이브 (`/archive` → `/archive/[bottleId]`):** No decorative page hero. Searchbar + horizontal series chips + 3-button tool row (`필터` full-screen `Sheet` with 6 accordions [회사·브랜드·시리즈·몰트 타입·증류소·캐스크] + ABV/vintage range · `정렬 기준` `Sheet` · `내림차순/오름차순`) + 2-col infinite bottle grid → Detail screen (`ArchiveImageCarousel` dot pager + `ImageLightbox` + bottle title + spec key-value table + `RichContent` tasting notes).
4. **예약 (`/reservation` → `/reservation/[noticeId]`):** Auth-gated (`LoginNotice` when signed out). `현재 진행 중인 예약` 2-col grid (or `EmptyState`) + `종료된 예약` 2-col grid → Detail screen (`Gallery` + `StatusBadge` + bottle/grade schedule table + live `ReservationTimer` + business/pickup location `Sheet` & quantity form or edit/cancel existing application + `RichContent` notice).
5. **스토어 (`/shop`, `/general-items/*`, `/ticket-products/*`, `/smart-order/*`, `/foreign/ticket-product/*`):** No decorative page hero. Channel switch (`일반상품` · `이용권` · `스마트오더`), Ticket `English / 日本語 · PayPal` link, Smart Order legal 19+ notice, item count, `장바구니 보기` / `비회원 주문 조회`, 2-col `ProductCard` grid (or `EmptyState`) → Product detail (square image + title/`SaleBadge` + price/stock/limit/validity + option `Sheet` + `Quantity` + `장바구니 담기` / `바로 주문하기` or `픽업 주문하기` + `RichContent` + shipping/ticket policy) → Cart, Checkout, Toss/PayPal payment flow, Foreign EN/JA ticket flow.
6. **소식 · 커뮤니티 · 공지 (`/board/{news|community}`, `/notices/*`):** Compact header without redundant title: single-line pinned notice strip (`Pin` + title + `전체 >`) + horizontal category tabs + expandable title search (`AnimatedDisclosure`) + `FeedRow` infinite list (avatar/author/date → title → optional 2-line preview only when API returns `content` → category badge + comments/views) + `ComposeButton` FAB → Post/Notice detail (body card + threaded comments + reply disclosure + composer) & Post editor (title + category + text/image upload up to 5).
7. **칼럼 (`/stories` → `/stories/[slug]`):** Header + searchbar + horizontal category pills + result count/reset + vertical `StoryCard` list (`1.8:1` cover + title + 2-line excerpt + category/read time) → Long-form article reader (`StoryMarkup`, collapsible TOC, saved scroll position, share, pinch-zoom image viewer).
8. **마이페이지 (`/my-page` + 8 Stack sub-routes):** Overview (profile card with actual NAVI/TALES membership tags → 3 shortcuts [`주문 내역`, `예약 내역`, `이용권 주문`] → `계정 관리` [`내 정보 수정`, `나의 멤버십`, `사업자 등록`] → `고객 지원` [`자주 묻는 질문`, `1:1 문의`] → `로그아웃`). Orders uses compact `OrderFilters` (`보틀내역 / 일반상품내역 / 이용권 내역` tabs + 1-row `주문 상태 | 과거 주문` `Sheet` selectors) + `HistoryCard` / `EmptyState` → Order detail (order/payment/bank-transfer/delivery/entitlements/management panels). Inquiries shows full-width `문의 작성` CTA + `EmptyState` / `HistoryCard` → inquiry thread & composer.
9. **인증 · 회사소개 · 약관 (`/sign-in`, `/sign-up`, `/find-password`, `/about`, `/terms`):** Sign-in (vertical logo + email/password with show/hide + sign-up/reset links), NICE identity verification modal, About (full-screen hero + `DISCOVER`/`TASTE`/`NAVIGATE` banners + `WHAT WE DO` 4 service cards), Terms with revision history.

## Product & Platform Guardrails

- **Real API Data Only:** Never invent fake order counts, loyalty points, membership tiers, or mock body previews not provided by backend endpoints.
- **Brand Assets:** Preserve original brand logos, 4 house brand emblems/backgrounds, and bottle photography in `assets/brand/` (`contain`, never distorted or cropped).
- **Platform Accessibility:** Honor `ReduceMotion`, `ReduceTransparency` (opaque fallbacks for iOS `GlassView`; never set `opacity < 1` on a parent of `GlassView`), `fontScale > 1.3` single-column reflow, and native iOS edge-swipe / Android back navigation.
- **Codebase Token Migration Note:** Current AS-IS tokens live in `src/components/native/ui.tsx` (`colors`, `styles`) and `src/components/native/material.tsx` (`material`, `GlassBackdrop`) — ignore `src/constants/theme.ts` (unused Expo template boilerplate). When implementing the Amber Cellar redesign in React Native, update `ui.tsx` and `material.tsx` as the single token source.
- **Verification:** `npm run web:compare` (web `3100` ↔ RN `8082`), `npm run design:compare` (`390×844` diff report `artifacts/design-sync/index.html`), Playwright `320/390/430px` visual & functional regression (`e2e/web/__screenshots__`), and [docs/mobile-loading.md](docs/mobile-loading.md).
