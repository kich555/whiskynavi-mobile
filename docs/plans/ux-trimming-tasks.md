# UX Trimming Execution Plan (`ux-trimming`)

> **Handoff Contract for Implementing Session**
> - **Branch**: `ux-trimming` (base `57df645`). Preserve existing uncommitted changes in the working tree (`src/app/(main)/(tabs)/_layout.tsx`, `src/components/native/{account,brand,editor,home-banner,segmented-pill,ui}.tsx`, `src/features/archive/screens.tsx`, `src/features/board/board-feed.tsx`, `src/lib/{in-app-link,responsive}.ts`, `scripts/audit-responsive-layout.mjs`, `tests/{in-app-link,responsive}.test.ts`).
> - **Runtime Stack**: Expo SDK `58.0.19`, `expo-router` `58.0.26`, `react-native` `0.88.0`, `react-native-screens` `4.30.0`, `react-native-reanimated` `4.7.1`, `react-native-gesture-handler` `3.3.0`, `@tanstack/react-query` `5.104.4`, `reactCompiler: true` (`app.json`).
> - **Execution Rule**: Complete one Task (`T-XX`) at a time in dependency order. Do not advance until all verification boxes for the current Task are checked green (`principle-sequence-verifiable-units`).
> - **Verification Rule**: Never treat a Playwright web preview pass as native iOS/Android proof (`verify-whiskynavi-mobile`). Native transition smoothness and input responsiveness MUST be verified on iOS Simulator / Android Emulator (and real device for operator review-gated items).
> - **Global Quality Gates (every Task)**:
>   - `npx tsc --noEmit`
>   - `npx expo lint`
>   - `npm test`
>   - `npm run format:check`

---

## Task Overview & Dependency Graph

| Task ID | Title | Depends On | Can Parallelize With | Files Touched | Review Gate |
| --- | --- | --- | --- | --- | --- |
| `T-01` | Remove JS-thread press re-renders and idle Sheet/Skeleton/Photo overhead on list screens | None | `T-03` | `src/components/native/brand.tsx`, `src/components/native/ui.tsx`, `src/components/native/skeleton.tsx`, `src/features/archive/screens.tsx`, `tests/` | No |
| `T-02` | Seed detail screens from list caches and defer heavy below-the-fold work past stack transition | `T-01` | None | `src/lib/detail-cache.ts` (new), `src/lib/use-after-transition.ts` (new), `src/components/native/archive-image-carousel.tsx`, `src/components/native/ui.tsx`, `src/features/archive/screens.tsx`, `src/features/board/screens.tsx`, `src/features/catalog/screens.tsx`, `src/features/reservation/screens.tsx`, `tests/` | No |
| `T-03` | Stabilize native Stack header elements and tune list-to-detail transition feel | None (best evaluated after `T-01` + `T-02` remove JS jank) | `T-01` | `src/app/(main)/_layout.tsx`, `src/components/native/ui.tsx` | **Yes** (UX motion/feel) |
| `T-04` | Fix shared keyboard avoidance in `Screen`, `Sheet`, and `InfiniteList` for iOS headers and Android edge-to-edge | None | `T-01`, `T-03` | `src/components/native/keyboard.tsx` (new), `src/components/native/ui.tsx`, `src/components/native/editor.tsx`, `src/app/_layout.tsx` (if `KeyboardProvider` used), `tests/` | **Yes** (real-device keyboard feel) |
| `T-05` | Fix community post sticky comment composer and inline reply/edit keyboard handling (`PostScreen`) | `T-04` | `T-02`, `T-03` | `src/features/board/screens.tsx`, `src/components/native/ui.tsx` (`InfiniteList` bottom safe-area & ref forwarding), `tests/` | **Yes** (real-device comment UX) |
| `T-06` | Add Camera / Photo Library / File source picker for `Editor` image attachments | None (benefits from `T-01` lazy `Sheet`) | `T-01`, `T-02`, `T-03`, `T-04` | `src/components/native/editor.tsx`, `src/lib/image-attachment.ts` (new), `app.config.ts`, `tests/image-attachment.test.ts` (new) | **Yes** (real-device picker & permissions) |
| `T-07` | Fix broken Column (`StoriesScreen`) list card layout and systemic `<Link asChild>` function-style wipe across app | None (share UI-thread press pattern with `T-01` if landed after `T-01`) | `T-03`, `T-04`, `T-06` | `src/features/editorial/screens.tsx`, `src/features/archive/screens.tsx`, `src/features/archive/static-screens.tsx`, `src/app/+not-found.tsx`, `src/components/native/ui.tsx` (`SurfaceLink`), `tests/link-as-child-style.test.ts` (new) | No (visual proof via Playwright + Maestro screenshots) |
| `T-08` | Fix oversized bottom gap under image in `ReservationCard` (and Smart Order / applied-thumb `4:5` cards missing `<Photo fill />`) | None | `T-01`..`T-07` | `src/features/reservation/screens.tsx`, `src/features/catalog/screens.tsx` | No (visual proof via Playwright + Maestro screenshots) |

```text
trunk (ux-trimming)
 ├── T-01 (List press latency + Photo/Skeleton/Sheet/FlatList overhead)
 │    └── T-02 (Detail cache seeding + Carousel layout stability + post-transition deferral)
 ├── T-03 (Stack header stability + transition animation tuning [Operator Review Gate])
 ├── T-04 (Shared keyboard avoidance for Screen/Sheet/InfiniteList on iOS & Android edge-to-edge [Operator Review Gate])
 │    └── T-05 (Community PostScreen sticky composer + inline comment reply/edit keyboard UX [Operator Review Gate])
 ├── T-06 (Editor image attachment source picker: Camera / Photo Library / Files + permissions [Operator Review Gate])
 ├── T-07 (StoriesScreen column list UI fix + systemic <Link asChild> style-wipe fix + regression guard)
 └── T-08 (ReservationCard + Smart Order + appliedThumb <Photo fill /> vertical gap fix)
```

*Recommended landing order*: `T-07` -> `T-08` (quick, isolated broken-UI fixes) -> `T-01` -> `T-02` -> `T-03` -> `T-04` -> `T-05` -> `T-06`. Measure jank removal in `T-01` + `T-02` BEFORE judging animation speed/style in `T-03`, so real frame drops are not masked by shortening animation duration.

---

## T-01: Remove JS-thread press re-renders and idle Sheet/Skeleton/Photo overhead on list screens

### Goal & Symptom
- **User symptom**: Tapping an item in Archive (and other list screens) feels sluggish/unresponsive ("둔감함"), and the list-to-detail push animation hitches once or twice mid-flight ("중간에 Throttling이 걸린 것처럼 뚝뚝 끊김").
- **Objective**: Eliminate JS-thread React re-renders during card press-in/press-out, stop mounting hidden `Sheet` modal trees inside `FlatList` headers, stop spawning per-image `Skeleton` native bridge calls/listeners for already-cached images, and stabilize `InfiniteList` virtualization.

### Verified Root Causes & Codebase Evidence
1. **JS-thread state re-render on press-in and press-out (`BottleCard` & `SurfaceLink`)**:
   - `src/components/native/brand.tsx:537-563`: `BottleCard` is not memoized, calls `useWindowDimensions()` per card instance, and holds `const [pressed, setPressed] = useState(false)` toggled by `onPressIn`/`onPressOut`. On a quick tap, touch-up triggers `setPressed(false)` re-rendering the entire card subtree (`Photo`, `Text`, price layout) on the exact same JS turn as `Link`'s `router.linkTo(...)`.
   - `src/components/native/ui.tsx:413-457`: `SurfaceLink` (used by `BoardScreen`'s `FeedRow`, `CatalogScreen` cards, `ReservationCard`) repeats the same `useState(pressed)` + `StyleSheet.flatten(style)` pattern on every press-in/press-out.
   - Note on `<Link asChild>`: Expo Router's `<Link asChild>` clones its child and merges `style`, which can conflict with function-valued `Pressable` `style={({ pressed }) => ...}` (`ui.tsx:412` comment). UI-thread Reanimated `useSharedValue` on an inner/wrapped `Animated.View` avoids both the `Link asChild` merge conflict AND React state re-renders.
2. **Per-image `Skeleton` spawns native IPC + event listeners + `Animated.loop` even for cached images**:
   - `src/components/native/ui.tsx:821-883` (`Photo`): Every `<Photo>` starts with `loadedUri = undefined` and mounts `<Loading variant="media" />`, then re-renders when `onLoad` sets `loadedUri`. It also omits `cachePolicy="memory-disk"` and `recyclingKey={uri}` on `expo-image` (unlike `StoryCard` in `src/features/editorial/screens.tsx:88-89`).
   - `src/components/native/skeleton.tsx:182-232` (`Skeleton`): Every single mounted `Skeleton` independently calls async `AccessibilityInfo.isReduceMotionEnabled()`, registers `AccessibilityInfo` + `AppState` listeners, triggers a `setReduceMotion` re-render, and runs its own `Animated.loop`. With 20 cards in Archive or multiple slides in `ArchiveImageCarousel`, this fires dozens of bridge calls and state updates mid-navigation.
   - **E2E contract to preserve**: `e2e/web/mobile.spec.ts:1628-1630` intercepts an uncached image URL (`/__test/photo.png`), asserts `getByTestId("skeleton-media")` is visible while loading, and asserts count `0` after load/error. Therefore `skeleton-media` MUST still appear for uncached in-flight images, and MUST be skipped only when the URI is already known loaded in memory.
3. **Closed `Sheet` modals remain fully mounted inside `ArchiveContent`'s `ListHeaderComponent` (and `BrandHeader`)**:
   - `src/components/native/ui.tsx:1563-1786` (`Sheet`): Always renders `<Modal visible={visible}>` with `<GestureHandlerRootView>`, `<GestureDetector>`, and the entire `children` subtree even when `visible={false}`.
   - `src/features/archive/screens.tsx:564-859`: `ArchiveContent` places TWO `<Sheet>` instances (`visible={expanded}` filter sheet containing 6 `<FilterOptions>` with `"브랜드"` default-open up to 100 `<ChoiceRow>` + `<LinearGradient>` nodes at lines `1664,1734-1750`, and `visible={sortOpen}` sort sheet) INSIDE `InfiniteList`'s `header` prop (`ListHeaderComponent`).
   - `src/components/native/brand.tsx:176-533`: `BrandHeader` (mounted in every `SectionTabs` layout) also renders a full-screen `<Sheet visible={open}>` with 3 menu groups while closed.
4. **Unoptimized `InfiniteList` (`FlatList`) configuration**:
   - `src/components/native/ui.tsx:1283-1389`: Passes inline arrow functions and fresh JSX elements to `renderItem`, `ListHeaderComponent`, `ListEmptyComponent`, `ListFooterComponent` without virtualization limits (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`).

### Scope & Dependencies
- [ ] **Depends on**: None
- [ ] **Files to edit**:
  - `src/components/native/brand.tsx` (`BottleCard`)
  - `src/components/native/ui.tsx` (`SurfaceLink`, `Photo`, `Sheet`, `InfiniteList`)
  - `src/components/native/skeleton.tsx` (`Skeleton`)
  - `src/features/archive/screens.tsx` (`ArchiveContent` Sheet placement)
  - `tests/` (add behavior unit tests for `Skeleton` shared motion/app-state subscription, `Photo` loaded-URI cache behavior, and `Sheet` lazy mounting)
- [ ] **Out of scope**: Detail screen query caching (`T-02`), Stack navigation animation options (`T-03`), changing visual styling/colors/layout geometry of cards or sheets.

### Implementation Checklist
- [ ] **Hoist `Skeleton` environment subscriptions (`src/components/native/skeleton.tsx`)**:
  - Extract a single module-level store (using `useSyncExternalStore`) for `reduceMotion` (`AccessibilityInfo`) and `appActive` (`AppState`) with ref-counted mount/unmount subscriptions so mounting N skeletons runs at most 1 `AccessibilityInfo.isReduceMotionEnabled()` call and 1 pair of listeners.
  - Keep `variant="media"` free of continuous `Animated.loop` overhead when unnecessary, or keep static/lightweight placeholder while preserving `testID="skeleton-media"`, `accessibilityRole="progressbar"`, and `accessibilityLabel`.
- [ ] **Optimize `Photo` (`src/components/native/ui.tsx`)**:
  - Add a bounded module-level `Set<string>` (`loadedPhotoUris`, e.g., FIFO cap 500) updated in `onLoad`.
  - Initialize loaded state from `Boolean(uri && loadedPhotoUris.has(uri))` so images already displayed in a list card do NOT mount `<Loading variant="media" />` or trigger a redundant `setLoadedUri` re-render on the detail screen.
  - Pass `cachePolicy="memory-disk"` and `recyclingKey={uri}` to `expo-image`'s `<Image>`.
  - Preserve uncached loading behavior so `e2e/web/mobile.spec.ts:1628-1630` (`skeleton-media` visible while in-flight, count 0 on load/error) stays green.
- [ ] **Move `BottleCard` and `SurfaceLink` press feedback off React state (`src/components/native/brand.tsx`, `src/components/native/ui.tsx`)**:
  - Replace `useState(pressed)` in `BottleCard` (`brand.tsx:538-563`) with UI-thread Reanimated `useSharedValue` (`opacity` + `scale` with fast ~60–90ms timing / snappy spring on `onPressIn`/`onPressOut`, `ReduceMotion.System`) applied to an `Animated.View` (or `AnimatedPressable`) while keeping `<Link href={...} asChild>` semantics, web anchor behavior, and `accessibilityLabel` intact.
  - Wrap `BottleCard` in `React.memo` and avoid per-card `useWindowDimensions()` calls if layout props (`compactWidth` / `stackB2bPrice` or `columns`) can be derived once at the list level or via a shared responsive value.
  - Replace `useState(pressed)` in `SurfaceLink` (`ui.tsx:428-455`) with UI-thread Reanimated opacity feedback (keep `focused` outline support for keyboard/web accessibility without re-rendering on touch press).
  - Verify `Pressable` inside `FlatList` gives immediate visual feedback on tap without breaking scroll gestures (`delayPressIn` behavior checked on iOS/Android).
- [ ] **Lazily mount `Sheet` modal content (`src/components/native/ui.tsx`)**:
  - Track `mounted` state inside `Sheet` (`const [mounted, setMounted] = useState(visible)`). Set `mounted = true` when `visible` becomes `true`, and set `mounted = false` only after the close animation finishes (or when `visible` becomes `false` externally without `dismiss` callback).
  - Return `null` when `!visible && !mounted` so closed `Sheet`s mount zero `Modal`/`GestureHandlerRootView`/`children` nodes.
  - Ensure `returnFocusRef` accessibility restoration (`ui.tsx:1549-1562`), backdrop tap dismiss, drag-to-dismiss, `onRequestClose`, and `testID="dropdown-sheet"` continue working identically when open.
- [ ] **Move `ArchiveContent` sheets out of `FlatList` header and tune `InfiniteList` (`src/features/archive/screens.tsx`, `src/components/native/ui.tsx`)**:
  - Move the filter `<Sheet visible={expanded}>` and sort `<Sheet visible={sortOpen}>` in `ArchiveContent` (`screens.tsx:564-859`) out of `InfiniteList`'s `header` prop so they render as siblings alongside `<InfiniteList>` inside a flex container.
  - Stabilize `InfiniteList`'s `FlatList` props (`initialNumToRender={8}`, `maxToRenderPerBatch={8}`, `windowSize={7}`, `updateCellsBatchingPeriod={50}`, `removeClippedSubviews={Platform.OS === "android"}`) and keep `ListHeaderComponent` / `ListFooterComponent` / `renderItem` stable across renders.

### Expected Observable Result
- Tapping a card in Archive, Community, Store, or Reservation gives immediate visual press feedback with zero JS-thread card re-render before navigation dispatch.
- Images already visible in a list card appear immediately without a `skeleton-media` flash when re-rendered elsewhere.
- Scrolling Archive and pushing detail screens no longer carries hidden `FilterOptions` / `BrandHeader` modal trees in the live React tree.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**:
  - `npm test` passes all existing tests.
  - New unit tests verify: (a) multiple `Skeleton` mounts trigger at most one `AccessibilityInfo.isReduceMotionEnabled` call, (b) `Photo` skips `skeleton-media` on a previously loaded URI while still showing it for an uncached URI, (c) `Sheet` renders `null` while closed and mounts/unmounts cleanly across open -> dismiss cycles.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run test:e2e:smoke` passes.
  - Targeted regression: `npx playwright test e2e/web/mobile.spec.ts e2e/web/menu-fullscreen.spec.ts e2e/web/navigation.spec.ts` passes (specifically confirming `skeleton-media` in-flight test at `mobile.spec.ts:1628`, `dropdown-sheet` filter/sort/menu tests, and `board-row` navigation).
- [ ] **Live Surface Verification (Native iOS / Android — Maestro)**:
  - `npm run test:e2e:ios -- --flow 01-archive` and `npm run test:e2e:ios -- --flow 12-main-navigation` (and Android equivalents when emulator is booted) pass.
  - Manual/recorded check on simulator/device: Archive filter sheet, sort sheet, and `BrandHeader` full-screen menu still open, drag-dismiss, and restore state cleanly.
- [ ] **Perf Check**:
  - Measure JS frame drops and render count during Archive scroll + card tap (React DevTools Profiler / RN Perf Monitor on iOS & Android release/dev build):
    - **Baseline**: Measure current trunk (`ux-trimming`) first — count `BottleCard` renders per tap (currently 2+ per card: press-in + press-out) and mounted child count under `ArchiveContent` while sheets are closed.
    - **Pass predicate**: `BottleCard` React commits on tap = `0` (press feedback runs purely on UI thread); closed `Sheet` mounts = `0` native views; no regression in `scripts/audit-responsive-layout.mjs`.

---

## T-02: Seed detail screens from list caches and defer heavy below-the-fold work past stack transition

### Goal & Symptom
- **User symptom**: Clicking an item in Archive/Board/Store/Reservation opens a blank/skeleton screen first (making the app feel unresponsive), and midway through the slide-in transition animation the UI hitches/stutters once or twice.
- **Objective**: Paint real item content (hero image, title, brand/meta, specs/price) on Frame 0 of the detail transition using already-fetched React Query list caches, remove `ArchiveImageCarousel` / `Gallery`'s `width=0` double-layout mount pass, and defer non-critical below-the-fold parsing/secondary API fanout until `transitionEnd` fires.

### Verified Root Causes & Codebase Evidence
1. **Zero `placeholderData` seeding from list caches -> Skeleton mounts on Frame 0, then swaps to full tree MID-TRANSITION**:
   - `BottleScreen` (`src/features/archive/screens.tsx:956-960`): `useQuery({ queryKey: ["bottle", id], queryFn: () => getApiV2BottlesId(id) })` shows `<Loading variant="detail" />` (`line 1018`) until the network responds — even though `BottleResponse` (`src/apis/generated/api.ts:3209-3252`) returned by `["bottles", ...]` (`ArchiveScreen`), `["home", "bottles"]` (`HomeScreen`), and `["brand-bottles", ...]` (`BrandScreen`) ALREADY contains all bottle fields except extra `imageUrls`!
   - `PostScreen` (`src/features/board/screens.tsx:363-373`): `["post", board, id]` / `["announcement", board, id]` ignores items already cached in `["board-list", board, ...]` and `["pinned", board]`.
   - `ProductScreen` (`src/features/catalog/screens.tsx:1303-1314`): `["product", channel, id]` ignores items already cached in `["catalog", channel]`.
   - `ReservationScreen` (`src/features/reservation/screens.tsx:932-940`): `["reservation-notice", related, id]` ignores items already cached in `["reservation-notices"]` and `["reservation-ended"]`.
   - When the HTTP response lands ~80–200ms after push (dead center of the ~350ms native slide animation), React synchronously unmounts `<Skeleton>` and mounts the entire detail tree mid-flight -> visible frame hitch!
2. **`ArchiveImageCarousel` and `Gallery` double-layout mount spike + key-based remount flash**:
   - `src/components/native/archive-image-carousel.tsx:61,95,112-186`: `width` initializes to `0`, rendering an empty `<View>` on Mount 1; `onLayout` then calls `setWidth(w)` mid-transition, forcing a second render + `useLayoutEffect` `scrollTo` + mounting `ScrollView` and `count + 2` `<Photo>` components.
   - `src/components/native/archive-image-carousel.tsx:36-38`: `<ImagePager key={JSON.stringify(unique)} ... />` forces a full unmount/remount of the pager whenever `unique` changes (e.g., when `placeholderData` `[imgUrl]` upgrades to `[imgUrl, ...imageUrls]` once detail fetch completes!), causing an unnecessary mid-transition remount & image flash.
   - `src/components/native/ui.tsx:899-926` (`Gallery`): Same `width = 0` -> `onLayout` -> `setWidth` double-render pattern.
3. **Heavy synchronous work & parallel secondary queries run during the push animation**:
   - `src/components/native/rich-content.tsx:161-167` (`RichContent`): Synchronously runs `htmlparser2`'s `parseDocument(html)` and mounts full rich-text/image node trees on initial detail mount, even though tasting notes / descriptions sit below the hero image & spec cards.
   - `ReservationScreen` (`src/features/reservation/screens.tsx:941-995`): Fires 4 queries simultaneously on mount (`reservation-notice`, `businesses`, `pickup-locations` with multi-page `Promise.all` fanout, `my-reservations`) plus `useReservationClock()` calling `setNow(Date.now())` on focus.
   - `PostScreen` (`src/features/board/screens.tsx:358-388`): Simultaneously runs `me`, `post`, `comments`, and `postApiBoardsBoardidPostsPostidViews` on mount.
   - **Verified Expo Router 58 API**: `node_modules/expo-router/build/react-navigation/native-stack/types.d.ts:18-22` confirms native-stack emits `transitionEnd` with `{ data: { closing: boolean } }`.

### Scope & Dependencies
- [ ] **Depends on**: `T-01` (builds on `Photo` loaded-URI cache so seeded hero images paint without `skeleton-media` flash).
- [ ] **Files to edit**:
  - `src/lib/detail-cache.ts` (new — pure typed helpers to look up cached list items from `QueryClient` without duplicating cache scanning across screens)
  - `src/lib/use-after-transition.ts` (new — hook subscribing to native-stack `transitionEnd` with immediate `true` on web and a ~380ms safety fallback for deep links / non-animated transitions)
  - `src/components/native/archive-image-carousel.tsx`
  - `src/components/native/ui.tsx` (`Gallery`)
  - `src/features/archive/screens.tsx` (`BottleScreen`, optional press-in prefetch in `BottleCard` or `ArchiveScreen`)
  - `src/features/board/screens.tsx` (`PostScreen`)
  - `src/features/catalog/screens.tsx` (`ProductScreen`)
  - `src/features/reservation/screens.tsx` (`ReservationScreen`)
  - `tests/detail-cache.test.ts` (new), `tests/use-after-transition.test.ts` (new)
- [ ] **Out of scope**: Changing API endpoints or server payloads, modifying Stack transition animation type (`T-03`).

### Implementation Checklist
- [ ] **Create pure list-to-detail cache lookup helper (`src/lib/detail-cache.ts`)**:
  - Implement typed lookup functions against `QueryClient` (`findCachedBottle(client, id)`, `findCachedPost(client, board, id, announcement)`, `findCachedProduct(client, channel, id)`, `findCachedReservationNotice(client, id)`).
  - Match the exact `InfiniteData<FeedPage<T>>` shape used by `useInfiniteFeed` (`src/lib/infinite-feed.ts`) and non-infinite list query shapes (`["home", "bottles"]`, `["pinned", board]`, `["reservation-ended"]`, brand product queries).
  - Return `undefined` safely on cache miss or shape mismatch; never mutate cached list entries.
- [ ] **Wire `placeholderData` (+ optional press-in prefetch) on detail screens**:
  - `BottleScreen` (`src/features/archive/screens.tsx:956-960`): Supply `placeholderData: () => findCachedBottle(client, id)` wrapped in the response shape expected by `query.data` (`{ data: cached, ... }` or unwrap cleanly so `query.data?.data` stays type-safe without `as any`). Keep `query.isLoading` (`!bottle && query.isPending`) for cold deep-link loads where no list cache exists.
  - Apply the same `placeholderData` pattern to `PostScreen` (`src/features/board/screens.tsx:363-373`), `ProductScreen` (`src/features/catalog/screens.tsx:1303-1314`), and `ReservationScreen` (`src/features/reservation/screens.tsx:932-940`, for `related === false`).
  - Ensure `isPlaceholderData` does NOT falsely display stale/missing detail-only sections (for example, do not flash "상세 정보가 없습니다" before the full detail query settles if `description` is undefined on placeholder data).
  - Add lightweight `queryClient.prefetchQuery` on `BottleCard` `onPressIn` (guarded by `staleTime` so already-fresh cache entries make zero network requests) to overlap network fetch with finger-up + transition start.
- [ ] **Eliminate `ArchiveImageCarousel` and `Gallery` double-layout mount & remount flash**:
  - In `src/components/native/archive-image-carousel.tsx`:
    - Initialize `width` from `Math.max(1, Math.min(windowWidth, 760) - 32)` (matching `styles.content` padding 16*2 & maxWidth 760) instead of `0`. In `onLayout`, update state only when `Math.abs(next - width) > 1`.
    - Remove `key={JSON.stringify(unique)}` remounting of `ImagePager`. Instead, keep slide `0` (`imgUrl`) mounted seamlessly when additional `imageUrls` append from the detail response, adjusting `looping` and `scrollTo` only if `count` transitions from `1` to `> 1` without resetting the active hero image.
  - In `src/components/native/ui.tsx` (`Gallery`, lines `899-926`): Initialize `width` from `useWindowDimensions()` similarly and update in `onLayout` only when `Math.abs(next - width) > 1`.
- [ ] **Create `useAfterTransition` and defer below-the-fold heavy work (`src/lib/use-after-transition.ts`)**:
  - Return `true` immediately when `Platform.OS === "web"`.
  - On native, start `false`, listen to `navigation.addListener("transitionEnd", (e) => { if (!e.data.closing) setSettled(true); })`, and install a fallback `setTimeout(..., 380)` so deep links, `replace`, or `animation: "none"` always settle.
  - Use `settled` on detail screens to defer heavy/secondary work past the 350ms push animation WITHOUT hiding above-the-fold hero/title/price/specs:
    - `BottleScreen`: Render hero carousel, brand/title/summary, pricing, and spec cards immediately; gate `<RichContent html={bottle.description} />` (below the fold) on `settled` (with a lightweight reserved minHeight/skeleton line if needed to avoid jump).
    - `PostScreen`: Render post header/title immediately; gate `comments` query `enabled: valid && !announcement && settled` and `postApiBoardsBoardidPostsPostidViews` fire-and-forget view ping on `settled`.
    - `ReservationScreen`: Render notice hero/title/price immediately; gate secondary queries (`businesses`, `pickup-locations`, `my-reservations`) on `enabled: signedIn && !related && settled`.

### Expected Observable Result
- Tapping a bottle/post/product/reservation from any list displays the real hero image, title, and core metadata on **Frame 0** of the slide-in transition (no full-screen skeleton flash).
- The slide-in animation runs smoothly without mid-flight hitches caused by Skeleton->Detail swaps, `ArchiveImageCarousel` `width=0` relayout, `RichContent` HTML parsing, or 4-way secondary API fanout.
- Cold deep links (e.g., `whiskynavi-e2e://archive/1` with empty list cache) still show `<Loading variant="detail" />` and load normally.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**:
  - `npm test` passes.
  - `tests/detail-cache.test.ts` tests cache hit from infinite pages, cache hit from home/pinned/ended queries, cache miss returning `undefined`, and duplicate/malformed page safety.
  - `tests/use-after-transition.test.ts` tests: web returns `true` immediately, native flips to `true` on `transitionEnd` (`closing: false`), ignores `transitionEnd` (`closing: true`), and falls back via timeout if no event fires.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run test:e2e:smoke` and `npm run test:e2e:routes` pass.
  - Targeted regression: `npx playwright test e2e/web/mobile.spec.ts e2e/web/navigation.spec.ts e2e/web/community-regression.spec.ts` passes (including `archive-image-carousel` swiping & pagination when `imageUrls` arrives).
- [ ] **Live Surface Verification (Native iOS / Android — Maestro)**:
  - `npm run test:e2e:ios -- --flow 01-archive`, `06-reservation`, `09-shopping`, `12-main-navigation`, `15-community-crud` (and Android equivalents) pass.
  - Cold deep-link test (`whiskynavi-e2e://archive/1` directly without visiting `/archive` first) still renders full bottle detail without error.
- [ ] **Perf Check**:
  - Record JS & UI FPS (RN Perf Monitor / Xcode Instruments Core Animation / Android Profile GPU Rendering) across 5 consecutive Archive -> Bottle -> Back transitions:
    - **Baseline**: Measure trunk (`ux-trimming`) first — record worst frame time (ms) and visible hitch count per transition.
    - **Pass predicate**: 0 full-screen `skeleton-detail` flashes on warm list-to-detail navigation; 0 mid-transition `ArchiveImageCarousel` empty-frame flashes; worst JS/UI frame time during the 350ms push transition improves measurably over baseline with no dropped-frame bursts (>32ms stalls).

---

## T-03: Stabilize native Stack header elements and tune list-to-detail transition feel

### Goal & Symptom
- **User symptom**: Even after eliminating JS jank, default native stack push transitions and inline header recreations can feel heavy/slow on list-to-detail navigation.
- **Objective**: Stabilize `Stack` header components in `(main)/_layout.tsx`, audit `Screen` safe-area/content-inset recalculations during push transitions, and evaluate/tune platform-appropriate transition options with explicit operator review before merging any motion change.

### Verified Root Causes & Codebase Evidence
1. **Inline header render functions in `src/app/(main)/_layout.tsx`**:
   - `src/app/(main)/_layout.tsx:16-22`: `headerTitle: () => (<Image source={require("../../../assets/brand/logo.png")} ... />)` is recreated inline on every layout render.
   - `src/app/(main)/_layout.tsx:32-48`: `archive/[bottleId]` defines an inline `headerLeft: () => (<Pressable ... />)` function.
2. **Expo SDK 58 (`react-native-screens` 4.30) Stack animation constraints**:
   - Verified in `node_modules/expo-router/build/react-navigation/native-stack/types.d.ts:593-626`:
     - Valid `animation` values: `"default"`, `"fade"`, `"fade_from_bottom"`, `"simple_push"`, `"slide_from_bottom"`, `"slide_from_right"` (Android), `"ios_from_right"` (Android), `"none"`.
     - **Critical iOS constraint**: `animationDuration` (ms, default `500`) ONLY applies to `simple_push`, `fade`, `fade_from_bottom`, and `slide_from_bottom`. Setting `animationDuration` alongside `animation: "default"` is silently ignored on iOS!
     - `simple_push` removes native shadow & native header cross-fade transition on iOS, making duration tunable (e.g., `200–250ms`), whereas `"default"` keeps full native UINavigationController interactive swipe-back physics.
     - On Android, `"ios_from_right"` or `"slide_from_right"` (or `"fade_from_bottom"`) gives a cleaner, snappier push than default Android activity/fragment animations while keeping `predictiveBackGestureEnabled: true` (`app.config.ts:61`) functional.
3. **Inset/layout recalculation check on `Screen` (`src/components/native/ui.tsx:1031-1090`)**:
   - `Screen` wraps every detail screen in `<SafeAreaView>` + `<KeyboardAvoidingView>` + `<ScrollView contentInsetAdjustmentBehavior="automatic">`. On iOS pushing from `NativeTabs` (`extendBehindTabBar` / floating tab bar) into a detail `Stack` screen (where the tab bar hides), verify that `SafeAreaView` bottom edges + `contentInsetAdjustmentBehavior="automatic"` do not trigger a mid-push vertical layout jump.

### Scope & Dependencies
- [ ] **Depends on**: Independent at the code level, but **execute and review AFTER `T-01` and `T-02`** so transition feel is judged on a jank-free baseline.
- [ ] **Files to edit**:
  - `src/app/(main)/_layout.tsx`
  - `src/components/native/ui.tsx` (only if `Screen` inset jump is reproduced on iOS/Android during transition inspection)
- [ ] **Out of scope**: Replacing Expo Router `Stack` with JS-driven `@react-navigation/stack` (would regress native gesture physics and memory), altering `NativeTabs` structure.

### Implementation Checklist
- [ ] **Extract stable memoized header components (`src/app/(main)/_layout.tsx`)**:
  - Hoist `BrandHeaderLogo` (`memo`) and `ArchiveBackButton` (`memo`) to module scope and pass stable references (`headerTitle: renderBrandHeaderLogo`, `headerLeft: renderArchiveBackButton`) so `Stack` does not reconcile new header function identities.
- [ ] **Audit `Screen` inset stability during `(tabs)` -> detail push**:
  - Test Archive -> Bottle detail and Board -> Post detail on iOS Simulator & Android Emulator (slow animations toggle in iOS Simulator: `Cmd+T` / Debug -> Slow Animations) to inspect whether header height, bottom safe-area inset, or `ScrollView` content offset shifts mid-push.
  - Fix any observed inset shift in `src/components/native/ui.tsx` (`Screen`) with minimal diff; skip if no jump occurs.
- [ ] **Prototype and compare transition options before committing (`playbooks/prototype.md`, `principle-experience-first`)**:
  - Compare 2 concrete options on real/simulated iOS and Android after `T-01` + `T-02` are in place:
    - **Option A (Native feel + Android snap)**: iOS keeps `animation: "default"` + `fullScreenGestureEnabled: true` (preserving native UINavigationController interactive pop & header transition); Android sets `animation: "ios_from_right"` (or `"slide_from_right"`).
    - **Option B (Faster custom-duration push)**: iOS uses `animation: "simple_push"` + `animationDuration: 220` (note trade-off: loses native header cross-fade & card shadow); Android uses `animation: "slide_from_right"`.
  - Present side-by-side trade-offs (duration, swipe-back feel, header transition quality) to the operator before finalizing the choice.

### Expected Observable Result
- Pushing and popping detail screens has zero header flicker or vertical content-inset jump.
- Transition pacing feels immediate and crisp on both iOS and Android without sacrificing interactive swipe-back or Android predictive back gestures.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**: `npm test` passes (including `tests/navigation-coverage.test.ts` and `tests/routes.test.ts`).
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run test:e2e:smoke` and `npm run test:e2e:routes` pass.
- [ ] **Live Surface Verification (Native iOS / Android — Maestro)**:
  - `npm run test:e2e:ios -- --flow 01-archive` and `npm run test:e2e:ios -- --flow 12-main-navigation` pass.
  - `npm run test:e2e:android -- --flow 01-archive` and `npm run test:e2e:android -- --flow 12-main-navigation` pass (when Android emulator is available).
  - Verify interactive iOS edge swipe-back (`gestureEnabled: true`) and Archive back button fallback (`router.canGoBack() ? router.back() : router.replace("/archive")`) both work cleanly.
- [ ] **Perf Check**:
  - Slow-animation inspection (iOS Simulator `Slow Animations`) confirms no mid-transition layout jump on header or scroll content, and steady frame pacing from tap to settled detail screen.
- [ ] **Operator Review Gate**:
  - Operator confirms preferred transition option (Option A vs Option B) on real device / simulator before merge.

---

## T-04: Fix shared keyboard avoidance in `Screen`, `Sheet`, and `InfiniteList` for iOS headers and Android edge-to-edge

### Goal & Symptom
- **User symptom**: Across the app, tapping a `TextInput` raises the mobile software keyboard directly over the input field, hiding what the user is typing and obscuring nearby submit buttons.
- **Objective**: Fix keyboard avoidance once at the shared container primitives (`Screen`, `Sheet`, `InfiniteList`, `Editor`) so every form screen and input-bearing bottom sheet stays fully visible and scrollable above the keyboard on both iOS (below Stack headers) and Android (`edgeToEdgeEnabled=true`).

### Verified Root Causes & Codebase Evidence
1. **Android edge-to-edge enabled while ALL `KeyboardAvoidingView`s disable Android behavior**:
   - `android/gradle.properties:53` sets `edgeToEdgeEnabled=true` (Android 15 / API 35+ & Expo SDK 58 standard). Under edge-to-edge, `android:windowSoftInputMode="adjustResize"` (`android/app/src/main/AndroidManifest.xml:20`) does NOT shrink the React Native root window frame when the IME opens (and `<Modal transparent>` used by `Sheet` does not resize either).
   - Yet EVERY `KeyboardAvoidingView` in the repo sets `behavior={Platform.OS === "ios" ? "padding" : undefined}`:
     - `src/components/native/ui.tsx:1042-1045` (`Screen` — wraps `PostForm`, `InquiryForm`, `InquiryDetail`, `SignInScreen`, `SignUpScreen`, `FindPasswordScreen`, `ProfileForm`, `BusinessSection`, `OrderDetailScreen` cancel reason, `GuestOrderLookup`, `CheckoutScreen`, `ForeignTicket` forms).
     - `src/components/native/ui.tsx:1572-1573` (`Sheet` — wraps `ArchiveContent` filter search + ABV/Vintage `Field`s at `src/features/archive/screens.tsx:756-825,1729` and `AdminActions` delete-reason `Field` at `src/features/board/screens.tsx:947`).
     - `src/features/board/screens.tsx:427-430` (`PostScreen` — handled in `T-05`).
   - Result on Android: software keyboard covers inputs near the lower half of every `Screen` and inside every `Sheet`.
2. **ZERO `keyboardVerticalOffset` across the entire codebase (breaks iOS Stack screens)**:
   - Verified in `node_modules/react-native/Libraries/Components/Keyboard/KeyboardAvoidingView.js:103-118`: `keyboardY = keyboardFrame.screenY - (keyboardVerticalOffset ?? 0)`.
   - All screens pushed under `src/app/(main)/_layout.tsx` sit below a native Stack header (~90–104pt including status bar), so `frame.y` is `0` while `keyboardFrame.screenY` is in full-screen coordinates. Omitting `keyboardVerticalOffset` causes iOS `KeyboardAvoidingView` to under-pad by the full header height (~90–104pt), leaving bottom inputs and submit buttons behind the iOS keyboard.
   - Note: `@react-navigation/elements` (`useHeaderHeight`) is NOT a direct dependency in `package.json` (`MODULE_NOT_FOUND`), and `react-native-reanimated`'s `useAnimatedKeyboard` (`4.7.1`) is marked `@deprecated Please use react-native-keyboard-controller instead`.
3. **No auto-scroll to focused inputs & inconsistent keyboard dismissal**:
   - `Screen` (`ui.tsx:1046-1088`) and `Sheet`'s `ScrollView` (`ui.tsx:1756-1768`) do not scroll newly focused bottom or multiline inputs (e.g., `Editor` at `src/components/native/editor.tsx:104`, `Field multiline` at `orders/screens.tsx:1116`, `board/screens.tsx:947`) into view with clearance above the keyboard.
   - `Screen` and `InfiniteList` (`ui.tsx:1283-1389`) omit `keyboardDismissMode` (only `StoriesScreen` sets `keyboardDismissMode="on-drag"` at `editorial/screens.tsx:224`).
   - Do NOT combine both `KeyboardAvoidingView behavior="padding"` AND iOS `ScrollView automaticallyAdjustKeyboardInsets={true}` simultaneously (causes double keyboard padding).

### Scope & Dependencies
- [ ] **Depends on**: None (if `T-01` is also in flight, coordinate `src/components/native/ui.tsx` edits).
- [ ] **Files to edit**:
  - `src/components/native/keyboard.tsx` (new — single source of truth for keyboard height/visibility state, container offset calculation, and focused-input scroll helper)
  - `src/components/native/ui.tsx` (`Screen`, `Sheet`, `InfiniteList`, `Field`)
  - `src/components/native/editor.tsx` (ensure multiline content growth / focus keeps cursor visible inside `Screen`)
  - `src/app/_layout.tsx` (only if `react-native-keyboard-controller` `KeyboardProvider` is chosen in Step 1)
  - `tests/keyboard.test.ts` (new)
- [ ] **Out of scope**: `PostScreen` sticky comment composer & inline comment reply/edit (`T-05`), visual restyling of inputs.

### Implementation Checklist
- [ ] **Choose & verify the keyboard avoidance engine first (prototype/check before wiring — `playbooks/prototype.md`)**:
  - **Preferred Option A (`react-native-keyboard-controller` — if compatible with Expo SDK 58 / RN 0.88 & web)**:
    - Check compatibility with `npx expo install react-native-keyboard-controller` (note: requires native rebuild for iOS/Android dev & E2E builds; verify web build `npm run build:web` succeeds with zero bundler errors).
    - Wrap root in `<KeyboardProvider>` (`src/app/_layout.tsx`), use `KeyboardAwareScrollView` inside `Screen` (`bottomOffset={24}`) and `Sheet`'s scroll body, and expose a shared `useKeyboardVisible()` hook for `T-05`.
  - **Fallback Option B (Zero new native deps — pure RN `KeyboardAvoidingView` + `measureInWindow`)**:
    - Build `src/components/native/keyboard.tsx` exporting:
      - `KeyboardContainer`: measures its own `windowY` via `viewRef.current?.measureInWindow((_, y) => ...)` on mount/layout and passes `keyboardVerticalOffset={windowY}` + `behavior="padding"` on **BOTH iOS and Android** (on Android API < 35 with `adjustResize`, `frame.height` already shrinks so `KeyboardAvoidingView`'s `Math.max(frame.y + frame.height - keyboardY, 0)` evaluates to `0` without double padding; on Android API 35+ edge-to-edge and inside `<Modal>`, it applies exact keyboard padding).
      - `useKeyboardState()`: subscribes to `keyboardWillShow`/`keyboardWillHide` (iOS) and `keyboardDidShow`/`keyboardDidHide` (Android) returning `{ visible, height }`.
      - `useScrollToFocusedInput(scrollRef)`: listens to keyboard show + input focus, uses `TextInput.State.currentlyFocusedInput()` + `measureLayout` relative to the `ScrollView` content container, and scrolls so the focused input (plus `24px` bottom clearance) sits cleanly above the keyboard.
- [ ] **Upgrade `Screen` (`src/components/native/ui.tsx:1010-1092`)**:
  - Replace bare `<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>` with the unified keyboard avoidance solution from Step 1 (one source of truth; no double-inset with `automaticallyAdjustKeyboardInsets`).
  - Add `keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}` on `Screen`'s `ScrollView` while keeping `keyboardShouldPersistTaps="handled"`.
  - Ensure `SafeAreaView` bottom padding drops to `0` while keyboard is open so no dead ~34pt gap sits between the scrolled form and keyboard top.
- [ ] **Upgrade `Sheet` (`src/components/native/ui.tsx:1423-1788`)**:
  - Replace `<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>` inside `Sheet`'s `<Modal>` so Android `<Modal>` sheets (Archive filter range `Field`s / search `Field`s, `AdminActions` delete reason `Field`) lift cleanly above the keyboard without clipping the `footer` buttons or hiding the focused `Field`.
  - Set `keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}` on `Sheet`'s `ScrollView` (`ui.tsx:1756`).
  - Verify `Sheet`'s Reanimated `offset` / drag-to-dismiss (`ui.tsx:1492-1541`) does not conflict with keyboard height adjustments.
- [ ] **Add `keyboardDismissMode` & ref/safe-area hooks to `InfiniteList` (`src/components/native/ui.tsx:1224-1392`)**:
  - Add `keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}` to `InfiniteList`'s `FlatList` (matching `StoriesScreen`).
  - Add optional `listRef` (`Ref<FlatList<T>>`) and `omitBottomSafeArea?: boolean` props so `T-05` (`PostScreen`) can scroll to focused inline comment inputs and avoid double bottom safe-area above its sticky composer.
- [ ] **Audit `Editor` multiline growth (`src/components/native/editor.tsx`)**:
  - Verify typing multiple lines into `Editor` (`PostForm`, `InquiryForm`, `InquiryDetail`) keeps the active caret and "문의 등록" / "등록" CTA reachable by scroll without the keyboard trapping the viewport.

### Expected Observable Result
- On both iOS and Android (including Android API 35+ edge-to-edge), focusing any `TextInput` or `Field` in `SignIn`, `SignUp`, `FindPassword`, `PostForm`, `InquiryForm`, `InquiryDetail`, `ProfileForm`, `BusinessSection`, `OrderDetail` (cancel reason), `Checkout`, `Archive` filter `Sheet`, or `AdminActions` `Sheet` keeps the input field completely above the keyboard.
- Dragging down on any form or list dismisses the keyboard naturally.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**:
  - `npm test` passes.
  - `tests/keyboard.test.ts` covers offset/inset calculation (including zero double-padding when frame already shrank, positive offset below Stack header, and web passthrough).
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run test:e2e:smoke` and `npm run build:web` pass (confirming zero web regression or native-only import leakage).
  - Targeted regression: `npx playwright test e2e/web/mobile.spec.ts e2e/web/community-regression.spec.ts e2e/web/moderation.spec.ts` passes.
- [ ] **Live Surface Verification (Native iOS & Android — Maestro + Manual Keyboard Check)**:
  - `npm run test:e2e:ios -- --flow 04-board-write`, `02-auth-profile`, `01-archive`, `14-checkout-validation`, `16-account-crud` pass.
  - `npm run test:e2e:android -- --flow 04-board-write`, `02-auth-profile`, `01-archive`, `14-checkout-validation`, `16-account-crud` pass.
  - Concrete native pass predicates (verify on BOTH iOS Simulator with software keyboard `Cmd+K` toggled ON and Android API 35+ Emulator):
    1. `PostForm` (`/board/community/posts/new`): Focus title & multiline `Editor` content -> active typing line stays completely above the keyboard.
    2. `ProfileForm` (`/my-page/profile`): Focus bottom "새 비밀번호 확인" field -> field scrolls above keyboard and "비밀번호 변경" button is reachable.
    3. `Archive` filter `Sheet` -> open "도수 · 빈티지 범위" -> focus "최대 빈티지" -> input stays above keyboard and sheet footer stays intact.
    4. `AdminActions` `Sheet` -> focus "관리자 삭제 사유" -> input stays above keyboard.
- [ ] **Operator Review Gate**:
  - Operator confirms keyboard show/hide animation and scroll clearance on real iOS/Android device before merge.

---

## T-05: Fix community post sticky comment composer and inline reply/edit keyboard handling (`PostScreen`)

### Goal & Symptom
- **User symptom**: In community/news post detail (`PostScreen`), tapping the bottom comment input ("댓글을 입력해 주세요...") or inline reply ("답글 쓰기") / edit ("댓글 수정") inputs causes the mobile keyboard to cover the input box and submit button.
- **Objective**: Keep the sticky comment composer anchored cleanly flush above the keyboard on both iOS and Android (zero overlap, zero extra safe-area gap), and ensure inline reply/edit inputs inside the comment `FlatList` scroll cleanly into view above the keyboard without colliding with the sticky composer.

### Verified Root Causes & Codebase Evidence
1. **`PostScreen`'s `KeyboardAvoidingView` fails on BOTH Android and iOS**:
   - `src/features/board/screens.tsx:427-430`:
     ```tsx
     <KeyboardAvoidingView
       style={boardStyles.postScreen}
       behavior={Platform.OS === "ios" ? "padding" : undefined}
     >
     ```
   - On Android (`edgeToEdgeEnabled=true`): `behavior` is `undefined`, so the sticky composer (`stickyComposerShell`, lines `610-667`) does not move at all when the keyboard rises -> completely covered!
   - On iOS: `keyboardVerticalOffset` is omitted (`0`), while `PostScreen` renders under `(main)/_layout.tsx`'s Stack header (~90–104pt). The sticky composer (~64pt tall) is under-padded by ~90pt -> completely hidden behind the iOS keyboard!
2. **Double bottom safe-area & open-keyboard bottom gap**:
   - `src/features/board/screens.tsx:432`: `<InfiniteList>` internally wraps its `FlatList` in `<SafeAreaView edges={["bottom", "left", "right"]}>` (`src/components/native/ui.tsx:1277-1281`), EVEN THOUGH `stickyComposerShell` sits immediately below it with its OWN `<SafeAreaView edges={["bottom"]}>` (`board/screens.tsx:610-613`).
   - When the keyboard opens, `stickyComposerShell`'s `<SafeAreaView edges={["bottom"]}>` keeps ~34pt of home-indicator bottom padding above the keyboard instead of collapsing to `0`.
3. **Inline comment reply & comment edit inputs inside `FlatList` are never scrolled above the keyboard AND collide with `stickyComposerShell`**:
   - `Comment` (`src/features/board/screens.tsx:169-195, 276-328`): Tapping "댓글 수정" mounts `<Field label="댓글 수정" multiline />` and tapping "답글 쓰기" mounts `<TextInput accessibilityLabel="답글" />` inside an `<AnimatedDisclosure>` inside a `FlatList` row.
   - Focusing either input raises the keyboard AND lifts `stickyComposerShell` (~64pt) on top of it, covering lower comments' inline inputs and wasting ~64pt of vertical viewport on an unused second composer.
   - Neither `Comment` nor `PostScreen` scrolls the `FlatList` to bring the focused inline reply/edit row into view.

### Scope & Dependencies
- [ ] **Depends on**: `T-04` (uses the shared keyboard avoidance primitive/hook from `src/components/native/keyboard.tsx` and `InfiniteList`'s `listRef` + `omitBottomSafeArea` props from `src/components/native/ui.tsx`).
- [ ] **Files to edit**:
  - `src/features/board/screens.tsx` (`PostScreen`, `Comment`)
  - `tests/` (unit test for `PostScreen` inline-composer coordination / bottom safe-area behavior if logic is extracted into a small helper)
- [ ] **Out of scope**: Comment API payloads, changing comment visual styling when keyboard is closed.

### Implementation Checklist
- [ ] **Replace `PostScreen`'s broken `KeyboardAvoidingView` (`src/features/board/screens.tsx:427-430, 609-669`)**:
  - Wire `PostScreen` to the shared keyboard avoidance mechanism from `T-04` (either `KeyboardAvoidingView`/`KeyboardStickyView` from `react-native-keyboard-controller` or `KeyboardContainer` from `src/components/native/keyboard.tsx` with `behavior="padding"` on both iOS & Android and exact `keyboardVerticalOffset`).
  - Pass `omitBottomSafeArea` to `PostScreen`'s `<InfiniteList>` (`line 432`) when the sticky composer bar is rendered (`!announcement && Boolean(post)`) so there is no dead safe-area gap between the comment list and the sticky bar.
  - Collapse `stickyComposerShell`'s bottom safe-area padding (`edges={keyboardVisible ? [] : ["bottom"]}` or `paddingBottom: keyboardVisible ? 0 : insets.bottom`) while the keyboard is visible so the composer sits flush on top of the keyboard.
  - Verify `stickyComposerInput` (`multiline`, `maxHeight: 110`, lines `1318-1334`) grows smoothly up to `maxHeight` while keeping the "등록" button aligned and fully tappable (`keyboardShouldPersistTaps="handled"`).
- [ ] **Coordinate inline reply/edit inputs with `FlatList` scroll and `stickyComposerShell` (`src/features/board/screens.tsx:169-328, 596-668`)**:
  - Pass `listRef` into `PostScreen`'s `<InfiniteList>` and pass each root comment's `index` + `onInlineFocus(index)` + `onInlineBlur()` callbacks into `Comment` (also propagate to nested reply `Comment` components using the root comment `index` so replying/editing nested replies scrolls the right row!).
  - When an inline reply or comment edit `TextInput` is focused:
    - Temporarily hide/collapse `stickyComposerShell` (only while inline input is actively focused, restoring it on blur/submit/close) so the user doesn't see two stacked composers above the keyboard.
    - Trigger `listRef.current?.scrollToIndex({ index, viewPosition: 0.35, animated: true })` (with a short delay or on keyboard-show so `AnimatedDisclosure` expansion + keyboard resize settle first, plus `onScrollToIndexFailed` fallback using `scrollToOffset`) so the inline input and "답글 등록"/"수정 저장" button sit cleanly above the keyboard.
  - On successful comment/reply/edit submission, call `Keyboard.dismiss()` (on native) after clearing the input so the newly posted comment is immediately visible.

### Expected Observable Result
- Tapping the bottom comment box in any community/news post raises the sticky composer flush above the keyboard on both iOS and Android (no clipping, no ~90pt offset bug, no ~34pt empty gap).
- Tapping "답글 쓰기" or "댓글 수정" on any comment (including the bottom-most comment) hides the redundant bottom composer and scrolls the inline input + submit button cleanly above the keyboard.
- Submitting a comment or reply dismisses the keyboard and reveals the newly added item.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**: `npm test` passes.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npx playwright test e2e/web/replies.spec.ts e2e/web/community-regression.spec.ts e2e/web/moderation.spec.ts` passes (confirming comment creation, inline reply, comment edit/delete, and admin actions stay green on web).
- [ ] **Live Surface Verification (Native iOS & Android — Maestro + Manual Keyboard Check)**:
  - `npm run test:e2e:ios -- --flow 15-community-crud` and `20-community-advanced` pass.
  - `npm run test:e2e:android -- --flow 15-community-crud` and `20-community-advanced` pass.
  - Concrete native pass predicates (verify on BOTH iOS Simulator with software keyboard ON and Android API 35+ Emulator):
    1. Open a post with 5+ comments -> tap sticky "댓글을 입력해 주세요..." -> composer and "등록" button sit flush directly above keyboard with 0px overlap and 0 extra bottom safe-area gap.
    2. Type 3–4 lines of text into sticky composer -> input expands up to `maxHeight: 110` cleanly above keyboard; tapping "등록" submits and dismisses keyboard.
    3. Scroll to the last comment -> tap "답글 쓰기" -> tap "답글을 입력해 주세요..." -> sticky composer yields, list scrolls so inline reply box and "답글 등록" button sit clearly above keyboard.
    4. Tap "댓글 수정" on own comment near bottom -> tap multiline edit box -> edit box and "수정 저장" button stay clearly above keyboard.
- [ ] **Operator Review Gate**:
  - Operator confirms sticky composer, inline reply, and inline edit keyboard behavior on real iOS/Android device before merge.

---

## T-06: Add Camera / Photo Library / File source picker for `Editor` image attachments

### Goal & Symptom
- **User symptom**: On post creation/editing (and inquiry) screens, tapping the image attachment button opens only the photo gallery immediately without offering the standard mobile choice between **카메라 (Camera)**, **사진 보관함 (Photo Library)**, and **파일 (Files)**.
- **Objective**: Present a clean 3-option attachment source picker (`카메라로 촬영`, `사진 보관함에서 선택`, `파일에서 선택`) whenever the user taps either attach button in `Editor`, normalize & validate files from all three sources uniformly, and declare explicit Korean camera/photo permissions in `app.config.ts`.

### Verified Root Causes & Codebase Evidence
1. **Direct single-source call in `Editor`**:
   - `src/components/native/editor.tsx:42-74`: `pickImage` directly calls `ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.9 })`. Both attach buttons (`accessibilityLabel="본문에 사진 추가"` at line `87` and `accessibilityLabel="사진 첨부"` at line `141`) invoke `pickImage`.
   - Fixing `Editor` automatically covers all 3 rich-text screens (`Laziness Protocol`):
     - `PostForm` (`src/features/board/screens.tsx:768`) — 글쓰기 / 게시글 수정
     - `InquiryForm` (`src/features/account/screens.tsx:2073`) — 1:1 문의 작성
     - `InquiryDetail` (`src/features/account/screens.tsx:2199`) — 1:1 문의 추가 메시지
2. **Required Expo modules are ALREADY installed (zero new dependencies)**:
   - `package.json:13,17`: `expo-image-picker` (`~58.0.10`) and `expo-document-picker` (`~58.0.4`) are already installed (and `expo-document-picker` is already used in `src/features/account/screens.tsx:1801`).
   - Verified in `node_modules/expo-image-picker/build/ImagePicker.d.ts:19,59,75`: `requestCameraPermissionsAsync()`, `launchCameraAsync()`, `launchImageLibraryAsync()`, and `getPendingResultAsync()` (Android activity-recreation safety) are available.
3. **Missing `expo-image-picker` config plugin in `app.config.ts` / `app.json`**:
   - `app.json:26-38` and `app.config.ts:65-82` do not configure `expo-image-picker`. Native permission strings in `ios/WhiskyNaviE2E/Info.plist:46-52` are currently default English strings, and `microphonePermission: false` is not explicitly set (photo-only capture should not request microphone permission).
4. **Platform pitfalls to avoid**:
   - **iOS Modal-over-Modal deadlock**: Opening `ImagePicker.launchCameraAsync` / `launchImageLibraryAsync` / `DocumentPicker.getDocumentAsync` while a React Native `<Modal>` (`Sheet`) is still open or mid-dismiss causes iOS to silently drop or hang the native system picker.
   - **Web browser user-activation**: On `Platform.OS === "web"`, browsers block file pickers opened after an async timer; launching a file/image picker on web MUST run synchronously inside the button press handler (no `setTimeout` delay).
   - **MIME type normalization**: Camera / DocumentPicker assets can omit `mimeType` or use uppercase extensions (`.JPG`, `.PNG`, `.WEBP`) or iOS HEIC (`image/heic`). `editor.tsx:52-54` currently rejects anything outside `["image/jpeg", "image/png", "image/webp"]`.
   - **Existing E2E selector**: `e2e/maestro/20-community-advanced.yaml:65` asserts `- assertVisible: 본문에 사진 추가`. Keep both `accessibilityLabel="본문에 사진 추가"` and `accessibilityLabel="사진 첨부"` intact.

### Scope & Dependencies
- [ ] **Depends on**: None (independent; works cleanly alongside `T-01` lazy `Sheet`).
- [ ] **Files to edit**:
  - `src/lib/image-attachment.ts` (new — pure asset normalization, MIME/extension resolution, 10MB/count validation, and FormData builder)
  - `src/components/native/editor.tsx` (3-option source chooser UI, permission handling, upload pipeline, Android `getPendingResultAsync` recovery)
  - `app.config.ts` (add `expo-image-picker` plugin with Korean `photosPermission`, `cameraPermission`, and `microphonePermission: false`)
  - `tests/image-attachment.test.ts` (new)
- [ ] **Out of scope**: Changing backend upload endpoint (`POST /api/boards/uploads`), changing the 5-image / 10MB server limit, adding video uploads or in-app image cropping UI.

### Implementation Checklist
- [ ] **Configure `expo-image-picker` plugin (`app.config.ts`)**:
  - Add `["expo-image-picker", { photosPermission: "게시글 및 문의에 사진을 첨부하기 위해 사진 보관함 접근 권한이 필요합니다.", cameraPermission: "게시글 및 문의에 첨부할 사진을 촬영하기 위해 카메라 접근 권한이 필요합니다.", microphonePermission: false }]` to `plugins` (filtering out any duplicate `"expo-image-picker"` entry from `config.plugins`).
- [ ] **Extract pure attachment validation & normalization module (`src/lib/image-attachment.ts`)**:
  - Define a unified `PickedImageAsset` type (`{ uri: string; fileName?: string | null; mimeType?: string | null; fileSize?: number | null }`) covering both `ImagePicker.ImagePickerAsset` and `DocumentPicker.DocumentPickerAsset`.
  - Implement `normalizeImageMimeType(mimeType, fileNameOrUri)`: resolves explicit `image/jpeg`, `image/png`, `image/webp` (case-insensitive) and falls back to extension inference (`.jpg`/`.jpeg`, `.png`, `.webp`) when native pickers omit `mimeType`.
  - Implement `validateImageAsset(asset, remainingSlots)`: enforces `remainingSlots > 0`, `fileSize <= 10 * 1024 * 1024` ("사진은 10MB 이하로 선택해 주세요."), and supported MIME ("JPEG, PNG, WebP 사진을 선택해 주세요.").
- [ ] **Add 3-option source chooser to `Editor` (`src/components/native/editor.tsx`)**:
  - Tapping either `본문에 사진 추가` or `사진 첨부` dismisses the keyboard (`Keyboard.dismiss()`) and presents the attachment source options:
    1. **카메라로 촬영**: checks/requests `ImagePicker.requestCameraPermissionsAsync()`; if denied, shows actionable Korean error message (offering `Linking.openSettings()` when `canAskAgain === false`); calls `ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.9 })`; catches unavailable-camera errors (e.g., iOS Simulator) with a friendly message.
    2. **사진 보관함**: calls `ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.9, allowsMultipleSelection: true, selectionLimit: Math.max(1, 5 - images.length) })` (with `preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible` on iOS if available in SDK 58 so HEIC converts to JPEG automatically!).
    3. **파일에서 선택**: calls `DocumentPicker.getDocumentAsync({ type: ["image/jpeg", "image/png", "image/webp"], copyToCacheDirectory: true, multiple: false })` (or `multiple: true` sliced to remaining slots `5 - images.length`).
  - **Prevent iOS Modal-over-Modal deadlock & preserve Web user-activation**:
    - Native: use either `ActionSheetIOS.showActionSheetWithOptions` on iOS + Amber Cellar `<Sheet>` on Android, OR if using Amber Cellar `<Sheet>` on both platforms, store a `pendingSource` ref/state and launch the native picker ONLY AFTER `Sheet`'s `<Modal>` has completely closed/unmounted (never while `visible` is still `true`!).
    - Web: open the `<Sheet>` options or trigger file input synchronously on button click without any deferred timeout between user click and picker invocation (hide "카메라로 촬영" on desktop web if unsupported, or show 사진/파일 directly).
  - **Upload pipeline**:
    - Support uploading 1..N selected assets sequentially (or batched up to `5 - images.length`) via `POST /api/boards/uploads`, updating `images` and `onChange` cleanly after each upload succeeds, and stopping with a clear `<Message error={task.error} />` if one fails while keeping already-uploaded thumbnails intact.
    - Check `ImagePicker.getPendingResultAsync()` on Android mount so photos taken by the camera survive Android `MainActivity` recreation under memory pressure.
  - Preserve existing `accessibilityLabel="본문에 사진 추가"`, `accessibilityLabel="사진 첨부"`, `testID="field-content"`, and `images.length / 5` counter UI.

### Expected Observable Result
- Tapping either image attach button in 글쓰기, 게시글 수정, 1:1 문의 작성, or 1:1 문의 추가 메시지 presents clear choices for **카메라로 촬영**, **사진 보관함**, and **파일에서 선택**.
- Selecting/capturing valid JPEG/PNG/WebP images uploads them into the attachment strip and inserts their `<img>` markup into the post/inquiry body cleanly on iOS, Android, and Web.
- Denying camera permission or selecting an unsupported/oversized file displays a clear Korean message without crashing.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**:
  - `npm test` passes.
  - `tests/image-attachment.test.ts` tests: MIME normalization (explicit MIME, missing MIME with `.jpg`/`.png`/`.webp` filename, unsupported `.gif`/`.pdf`), 10MB boundary validation, remaining-slot cap (`5 - current`), and normalization of both `ImagePickerAsset` and `DocumentPickerAsset` shapes.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run build:web` and `npm run test:e2e:smoke` pass.
  - Targeted regression: `npx playwright test e2e/web/community-regression.spec.ts` passes, plus verify clicking "본문에 사진 추가" / "사진 첨부" opens the source options and allows selecting an image without console/runtime errors.
- [ ] **Live Surface Verification (Native iOS & Android — Maestro + Real Device/Simulator)**:
  - `npm run test:e2e:ios -- --flow 04-board-write` and `20-community-advanced` pass (confirming `본문에 사진 추가` selector remains intact).
  - `npm run test:e2e:android -- --flow 04-board-write` and `20-community-advanced` pass.
  - Concrete native pass predicates (verify on BOTH iOS and Android):
    1. Tapping "본문에 사진 추가" or "사진 첨부" opens the 3 options (`카메라로 촬영`, `사진 보관함`, `파일에서 선택`) cleanly without modal hang.
    2. Selecting **사진 보관함** opens the native photo picker (no iOS modal-presentation freeze) and uploads chosen photo(s) up to 5 max.
    3. Selecting **파일에서 선택** opens the native Files / Document provider filtered to images and uploads chosen file.
    4. Selecting **카메라로 촬영** prompts with Korean permission text on first use, opens camera on real device (or shows graceful fallback message on iOS Simulator without camera), and uploads the captured photo.
- [ ] **Operator Review Gate**:
  - Operator confirms all 3 attachment paths (Camera, Photo Library, Files) and permission prompts on real iOS and Android devices before merge.

---

## T-07: Fix broken Column (`StoriesScreen`) list card layout and systemic `<Link asChild>` function-style wipe across app

### Goal & Symptom
- **User symptom**: The Column list page (`/stories`, `StoriesScreen`) UI looks visibly broken — cards lose their horizontal thumbnail+text layout, card borders, backgrounds, padding, rounded corners, and vertical spacing.
- **Objective**: Fix the root cause wiping styles on `StoryCard` (and all 5 other identical sites in the repo), restore featured hero card cover/text alignment, align `StoriesScreen` safe-area wrapping with other `SectionTabs` lists, and encode a permanent static test preventing `<Link asChild>` + function-valued `style` regressions (`principle-encode-lessons-in-structure`).

### Verified Root Causes & Codebase Evidence
1. **CRITICAL — `@radix-ui/react-slot` silently wipes `<Pressable style={({ pressed }) => ...}>` to `{}` under `<Link asChild>`**:
   - In Expo Router 58 (`node_modules/expo-router/build/link/BaseExpoRouterLink.js` -> `node_modules/expo-router/build/ui/Slot.js`), `<Link asChild>` renders `@radix-ui/react-slot`'s `Slot`.
   - Verified in `node_modules/@radix-ui/react-slot/dist/index.js:132-133`:
     ```js
     } else if (propName === "style") {
       overrideProps[propName] = { ...slotPropValue, ...childPropValue };
     ```
   - Spreading a function (`{ ...(({ pressed }) => [...]) }`) in JavaScript produces **`{}`** — erasing the ENTIRE `style` prop!
   - **Direct impact on `StoriesScreen`** (`src/features/editorial/screens.tsx:74-82, 142-150`):
     - Featured hero card (`line 74-82`): `css.heroCard` (`marginBottom: 14`, `borderRadius`, `borderWidth`, `borderColor`, `backgroundColor`, `overflow: "hidden"`) is wiped to `{}` -> no rounded clipping, no border, no bottom spacing!
     - All regular row cards (`line 142-150`): `css.rowCard` (`flexDirection: "row"`, `alignItems: "stretch"`, `gap: 14`, `padding: 12`, `marginBottom: 12`, `borderRadius`, `borderWidth`, `borderColor`, `backgroundColor`, `overflow: "hidden"`) is wiped to `{}` -> cards collapse into unstyled vertical stacks with the 96x96 thumbnail dumped above text and zero card framing!
   - **Same exact bug found in 5 more sites across the codebase (`Fix Root Causes`: fix the pattern everywhere)**:
     1. `src/features/archive/screens.tsx:1611-1628` (`BrandScreen` series `"제품 보러가기"` link — `flexDirection: "row"`, `minHeight: 40`, `gap: 5` wiped to `{}`)
     2. `src/features/archive/static-screens.tsx:445-458` (`AboutScreen` `"발매 위스키 둘러보기"` primary CTA pill — completely unstyled!)
     3. `src/features/archive/static-screens.tsx:471-488` (`AboutScreen` `"브랜드 알아보기"` secondary CTA pill — completely unstyled!)
     4. `src/features/archive/static-screens.tsx:563-586` (`TermsScreen` revision pill links — completely unstyled & broken `onLayout` pill alignment!)
     5. `src/app/+not-found.tsx:71-82` (`NotFound` `"홈으로 돌아가기"` CTA button — completely unstyled!)
2. **Hero card cover vs body alignment regression in `src/features/editorial/screens.tsx:83-116, 898-930`**:
   - Current working tree sets `padding: 16` on `heroMediaFrame` while `<Image testID="story-cover" style={[StyleSheet.absoluteFill, css.heroCover]} />` fills `(x: 0, width: W)` and `<View testID="story-body" style={css.heroOverlayBody}>` sits inset by 16px `(x: 16, width: W - 32)`.
   - This violates `e2e/web/community-regression.spec.ts:255-258`, which asserts `Math.abs(imageBox.x - textBox.x) <= 1` and `Math.abs(imageBox.width - textBox.width) <= 1` at `320px`, `390px`, and `430px`.
3. **`StoriesScreen` `FlatList` container safe-area consistency (`src/features/editorial/screens.tsx:215-225`)**:
   - `StoriesScreen` renders a raw `<FlatList contentInsetAdjustmentBehavior="automatic" ...>` directly inside `SectionTabs`'s `<TabSlot>` without `<SafeAreaView>` (unlike `BoardScreen`'s `<InfiniteList>` at `src/components/native/ui.tsx:1274-1282`, which respects `useInsideNativeTabs()` bottom safe-area edges).

### Scope & Dependencies
- [ ] **Depends on**: None (if landing after `T-01`, reuse `T-01`'s upgraded `SurfaceLink` with UI-thread press feedback).
- [ ] **Files to edit**:
  - `src/features/editorial/screens.tsx` (`StoryCard`, `StoriesScreen`, `css`)
  - `src/features/archive/screens.tsx` (`BrandScreen` `"제품 보러가기"` link at line `1611`)
  - `src/features/archive/static-screens.tsx` (`AboutScreen` lines `445,471`, `TermsScreen` line `563`)
  - `src/app/+not-found.tsx` (line `71`)
  - `tests/link-as-child-style.test.ts` (new — static regression test forbidding `<Link ... asChild>` direct child with function-valued or array `style`)
- [ ] **Out of scope**: Changing editorial content/JSON data (`src/data/editorial/library.json`), changing `StoryScreen` reader layout beyond any shared styles.

### Implementation Checklist
- [ ] **Fix `StoryCard` (`src/features/editorial/screens.tsx:60-189`)**:
  - Replace `<Link asChild><Pressable style={({ pressed }) => [css.heroCard, ...]}>` and `<Link asChild><Pressable style={({ pressed }) => [css.rowCard, ...]}>` with `SurfaceLink` (from `@/components/native/ui`, passing `href` resolved string `/stories/${story.slug}`, `testID={\`story-card-${story.slug}\`}`, and `style={css.heroCard}` / `style={css.rowCard}` — plain object/flattened styles, NEVER a function passed directly to a `<Link asChild>` child!).
  - Fix `heroMediaFrame` / `heroOverlayBody` / `featuredPill` geometry (`lines 83-116, 898-930`):
    - Remove `padding: 16` from `heroMediaFrame` (keep `width: "100%"`, `minHeight: 212`, `position: "relative"`, `justifyContent: "space-between"`, `gap: 16`).
    - Put `marginTop: 16, marginHorizontal: 16` on `featuredPill` (or wrap it in a padded top row) and `paddingHorizontal: 16, paddingBottom: 16` on `heroOverlayBody` (`testID="story-body"`).
    - Verify `story-cover` (`StyleSheet.absoluteFill`) and `story-body` share the exact same `x` and `width` (`|imageBox.x - textBox.x| <= 1` and `|imageBox.width - textBox.width| <= 1`), while still growing vertically cleanly at large `fontScale` without clipping text!
  - Wrap `StoriesScreen`'s `<FlatList>` in `<SafeAreaView edges={insideNativeTabs && Platform.OS === "android" ? ["left", "right"] : ["bottom", "left", "right"]} style={css.list}>` (matching `InfiniteList` at `ui.tsx:1274-1282`) and remove `contentInsetAdjustmentBehavior="automatic"` if it adds double insets inside `TabSlot`.
- [ ] **Fix all 5 remaining `<Link asChild>` + function-style sites across the repo**:
  - `src/features/archive/screens.tsx:1611`: replace with `SurfaceLink` (or pass flattened static object style + inner press wrapper / UI-thread press state).
  - `src/features/archive/static-screens.tsx:445, 471`: replace with `SurfaceLink` (or `Action` with `onPress={() => go(...)}` if button semantics fit better, keeping `accessibilityLabel` intact).
  - `src/features/archive/static-screens.tsx:563`: replace `<Link asChild><Pressable style={({ pressed }) => ...}>` with `SurfaceLink` (adding `onLayout` prop forwarding to `SurfaceLink` if needed for `revSeg.onSegmentLayout(rev.href)`!) or plain flattened object style so `TermsScreen` revision pills render with full styling and accurate `SlidingPillContainer` thumb measurement.
  - `src/app/+not-found.tsx:71`: replace with `SurfaceLink` or flattened object style (`StyleSheet.flatten([styles.button, { width: "100%", marginTop: 8 }])`).
- [ ] **Add permanent static regression test (`tests/link-as-child-style.test.ts` — `principle-encode-lessons-in-structure`)**:
  - Scan all `src/**/*.{ts,tsx}` files and fail if any `<Link ... asChild>` directly wraps a child whose `style` prop is a function (`style={({ pressed }) => ...}`) or raw array (`style={[...]}`), which Expo Router's `Slot` either wipes to `{}` or throws on in dev mode.

### Expected Observable Result
- Column list (`/stories`) renders with a framed full-bleed featured hero card (rounded corners, subtle border, aligned gradient + text overlay) followed by horizontal row cards (96x96 thumbnail on the left, category/title/description/reading-time on the right, card surface + border + 12px spacing).
- `AboutScreen`, `TermsScreen`, `BrandScreen` `"제품 보러가기"`, and `+not-found` links all regain their intended pill/button/row styling.
- CI unit tests permanently block future `<Link asChild>` function-style regressions.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**:
  - `npm test` passes, including new `tests/link-as-child-style.test.ts` passing with 0 violations across `src/`.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npx playwright test e2e/web/community-regression.spec.ts e2e/web/navigation.spec.ts` passes — specifically `column image and text align at 320px/390px/430px` (`community-regression.spec.ts:247`) AND `column cover failure leaves its title and detail link usable` (`line 265`).
  - Capture screenshot of `/stories` at 390px width and verify: (a) featured card has rounded corners + border + margin, (b) row cards render horizontally (`thumb` left, `story-body` right) with visible card background, border, padding, and spacing, (c) `AboutScreen` and `TermsScreen` buttons/pills render styled.
- [ ] **Live Surface Verification (Native iOS / Android — Maestro)**:
  - `npm run test:e2e:ios -- --flow 18-content-auxiliary` (and Android equivalent) passes.
  - Visually inspect `/stories` on iOS Simulator & Android Emulator (normal and large font scale) to confirm hero card, horizontal row cards, category sliding pills, and bottom safe-area scrolling are clean.
- [ ] **Perf / Layout Regression Check**:
  - `node scripts/audit-responsive-layout.mjs` passes with 0 new warnings/violations.

---

## T-08: Fix oversized bottom gap under image in `ReservationCard` (and Smart Order / `appliedThumb` `4:5` cards)

### Goal & Symptom
- **User symptom**: On the Reservation list (`/reservation`), the gap between the bottle image and the brand/title text underneath looks noticeably wider than on Archive (`BottleCard`) and other cards.
- **Confirmed mathematically**: Yes — on a 390px 2-column grid (~173px card width), `ReservationCard` leaves **~51px of empty dead space inside the bottom of its thumbnail container** (plus `10px` `cardBody` padding = **~61px total gap** vs `BottleCard`'s `8px + 10px = 18px`, >3x wider!).

### Verified Root Causes & Codebase Evidence
1. **1:1 default `<Photo>` pinned to the top of a `4:5` portrait thumbnail container**:
   - `Photo` (`src/components/native/ui.tsx:192-198, 837-847`) defaults to `styles.image` (`width: "100%", aspectRatio: 1`) unless `fill={true}` is passed (`{ width: "100%", height: "100%", aspectRatio: undefined }`).
   - `BottleCard` (`src/components/native/brand.tsx:572-580, 686-704`) correctly uses `imageStage` (`aspectRatio: 4 / 5, padding: 8, justifyContent: "center", alignItems: "center"`) + `<Photo ... fill />`, so the bottle fills the full `4:5` stage vertically centered.
   - `ReservationCard` (`src/features/reservation/screens.tsx:306-311, 762-772`) sets `reservationStyles.thumbnail` to `aspectRatio: 4 / 5, padding: 8` (default `justifyContent: "flex-start"`) and renders `<Photo uri={notice.bottleImgUrl} label={...} backgroundColor="transparent" />` **WITHOUT `fill`**.
   - As a result, the square `1:1` `<Photo>` stops `~51px` short of the bottom of the `4:5` thumbnail box, creating a large empty slab directly above the text block!
2. **Same exact missing-`fill` fault in 2 more `4:5` portrait containers (`Fix Root Causes`)**:
   - `CatalogScreen` Smart Order cards (`src/features/catalog/screens.tsx:454-464, 677-685`): `smartThumbnail` overrides `thumbnail` to `aspectRatio: 4 / 5`, but `<Photo uri={product.imageUrl} ... />` omits `fill` -> identical ~51px bottom dead gap on Smart Order cards!
   - `ReservationScreen` `appliedThumb` (`src/features/reservation/screens.tsx:609-619, 1242-1248`): `width: 68, height: 86` (~`4:5` portrait) renders `<Photo ... />` without `fill` -> square `60x60` top-pinned image with `18px` dead bottom gap!
   - (Already correct for reference: `BottleCard` at `brand.tsx:579`, `MyReservations` `bottleThumb` at `account/screens.tsx:1560`, and `ArchiveImageCarousel` at `archive-image-carousel.tsx:177` all pass `fill`.)

### Scope & Dependencies
- [ ] **Depends on**: None (fully independent; tiny localized diff).
- [ ] **Files to edit**:
  - `src/features/reservation/screens.tsx` (`ReservationCard` line `768`, `reservationStyles.thumbnail` line `306`, `appliedThumb` line `1243`)
  - `src/features/catalog/screens.tsx` (`CatalogScreen` product card line `460`, `commerceStyles.thumbnail` line `677`)
- [ ] **Out of scope**: Changing card aspect ratios (`4:5` vs `1:1`) or altering `BottleCard` (`brand.tsx`).

### Implementation Checklist
- [ ] **Fix `ReservationCard` and `appliedThumb` (`src/features/reservation/screens.tsx`)**:
  - Pass `fill` to `<Photo>` in `ReservationCard` (`line 768`) and wrap inside an inner frame (or ensure `width: "100%", height: "100%"` works identically on web and native inside the `aspectRatio: 4 / 5, padding: 8` container, matching `BottleCard`'s `imageStage` + `imageFrame` pattern at `brand.tsx:686-704`).
  - Add `justifyContent: "center"`, `alignItems: "center"`, `overflow: "hidden"` to `reservationStyles.thumbnail` (`line 306`).
  - Pass `fill` to `<Photo>` inside `appliedThumb` (`line 1243`) and ensure `justifyContent: "center", alignItems: "center"` on `appliedThumb` (`line 609`).
- [ ] **Fix `CatalogScreen` Smart Order / General thumbnail (`src/features/catalog/screens.tsx`)**:
  - Pass `fill` to `<Photo>` in `CatalogScreen` (`line 460`) and add `justifyContent: "center"`, `alignItems: "center"`, `overflow: "hidden"` (and inner `100% x 100%` frame if needed for web `aspectRatio` + `padding` consistency) on `commerceStyles.thumbnail` (`line 677`).
- [ ] **Compare rendered gap parity against `BottleCard`**:
  - Verify `ReservationCard` (`thumbnail` bottom padding `8px` + `cardBody` top padding `10px` = `18px`) now matches `BottleCard` (`imageStage` bottom padding `8px` + body `paddingTop: 10px` = `18px`) identically on both Web and Native!

### Expected Observable Result
- Reservation list cards (both active and ended), Smart Order list cards, and applied-reservation mini thumbnails fill their `4:5` image frames cleanly with vertical centering and the exact same ~18px image-to-text spacing as Archive `BottleCard`s.

### Verification
- [ ] **Static / Type / Lint**: `npx tsc --noEmit && npx expo lint && npm run format:check` pass with 0 errors.
- [ ] **Unit / Behavior Tests**: `npm test` passes.
- [ ] **Live Surface Verification (Web Preview — Playwright)**:
  - `npm run test:e2e:smoke` passes.
  - Inspect rendered bounding boxes on `/reservation` and `/smart-order` at 390px width: `Math.abs((imgBox.y + imgBox.height) - (thumbBox.y + thumbBox.height - 8)) <= 2` (image fills full 4:5 height inside 8px padding, NOT truncated to 1:1 square!).
- [ ] **Live Surface Verification (Native iOS / Android — Maestro)**:
  - `npm run test:e2e:ios -- --flow 06-reservation` and `17-commerce-channels` (and Android equivalents) pass.
  - Visual screenshot check on `/reservation` and `/smart-order` confirms image-to-text gap matches `/archive` `BottleCard`.
- [ ] **Layout Regression Check**:
  - `node scripts/audit-responsive-layout.mjs` passes with 0 new warnings.
