import {
  AnimatedDisclosure,
  DisclosureIndicator,
} from "@/components/native/disclosure";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import {
  memo,
  type ComponentRef,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, Stack, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookOpen,
  ChevronDown,
  X,
  Search,
  Share2,
  ZoomIn,
} from "lucide-react-native";
import {
  Badge,
  EditorialEyebrow,
  SurfaceLink,
  colors,
  useInsideNativeTabs,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  categories,
  filterStories,
  findStory,
  type Story,
  type Block,
} from "./content";
import { StoryMarkup } from "./markup";
import { storage } from "@/lib/storage";
import { editorialImages } from "./images";
import { shouldStackCompactRow } from "@/lib/responsive";
import { createURL } from "expo-linking";

const StoryCard = memo(function StoryCard({
  story,
  featured = false,
}: {
  story: Story;
  featured?: boolean;
}) {
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = story.cover ? editorialImages[story.cover] : undefined;
  const hasCover = Boolean(cover && !coverFailed);
  if (featured) {
    return (
      <SurfaceLink
        href={`/stories/${story.slug}`}
        testID={`story-card-${story.slug}`}
        style={css.heroCard}
      >
        {hasCover ? (
          <View style={css.heroMediaFrame}>
            <Image
              testID="story-cover"
              source={cover}
              onError={() => setCoverFailed(true)}
              contentFit="cover"
              cachePolicy="memory-disk"
              recyclingKey={story.id}
              style={[StyleSheet.absoluteFill, css.heroCover]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={["#13131308", "#1313138c", "#131313f2"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={css.featuredPillWrap} pointerEvents="none">
              <View style={css.featuredPill}>
                <Text style={css.featuredPillText}>
                  FEATURED · {story.categoryLabel}
                </Text>
              </View>
            </View>
            <View testID="story-body" style={css.heroOverlayBody}>
              <Text numberOfLines={2} style={css.heroTitle}>
                {story.title}
              </Text>
              <Text numberOfLines={1} style={css.heroDescription}>
                {story.description || "다음 이야기를 준비하고 있습니다."}
              </Text>
              <Text style={css.heroMeta}>
                읽기 {story.readingMinutes}분
                {story.status === "draft" ? " · 검토 중" : ""}
              </Text>
            </View>
          </View>
        ) : (
          <View testID="story-body" style={css.heroFallbackBody}>
            <View style={css.heroFallbackTop}>
              <View style={css.featuredPill}>
                <Text style={css.featuredPillText}>
                  FEATURED · {story.categoryLabel}
                </Text>
              </View>
              <BookOpen color={amberCellar.colors.outline} size={18} />
            </View>
            <Text style={css.heroTitle}>{story.title}</Text>
            <Text numberOfLines={2} style={css.heroDescription}>
              {story.description || "다음 이야기를 준비하고 있습니다."}
            </Text>
            <Text style={css.heroMeta}>
              읽기 {story.readingMinutes}분
              {story.status === "draft" ? " · 검토 중" : ""}
            </Text>
          </View>
        )}
      </SurfaceLink>
    );
  }
  return (
    <SurfaceLink
      href={`/stories/${story.slug}`}
      testID={`story-card-${story.slug}`}
      style={css.rowCard}
    >
      <View style={css.thumbFrame}>
        {hasCover ? (
          <Image
            testID="story-cover"
            source={cover}
            onError={() => setCoverFailed(true)}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={story.id}
            style={css.thumbImage}
          />
        ) : (
          <View style={css.thumbPlaceholder}>
            <BookOpen color={amberCellar.colors.outline} size={20} />
          </View>
        )}
      </View>
      <View testID="story-body" style={css.rowBody}>
        <View style={css.rowTop}>
          <Text style={css.rowCategory}>{story.categoryLabel}</Text>
          <Text numberOfLines={2} style={css.rowTitle}>
            {story.title}
          </Text>
          <Text numberOfLines={1} style={css.rowDescription}>
            {story.description || "다음 이야기를 준비하고 있습니다."}
          </Text>
        </View>
        <View style={css.rowFooter}>
          <Text style={css.meta}>
            읽기 {story.readingMinutes}분
            {story.status === "draft" ? " · 검토 중" : ""}
          </Text>
          <ArrowRight size={15} color={amberCellar.colors.outline} />
        </View>
      </View>
    </SurfaceLink>
  );
});

export function StoriesScreen() {
  const insideNativeTabs = useInsideNativeTabs();
  const skipBottomSafeArea = insideNativeTabs && Platform.OS === "android";
  const [category, setCategory] = useState("all");
  const categorySeg = useSlidingSegments(category);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  const deferred = useDeferredValue(query);
  const categoryLabel = categories.find((item) => item.id === category)?.label;
  const hasFilters = query.length > 0 || category !== "all";
  const resetFilters = () => {
    setQuery("");
    setCategory("all");
  };
  const data = useMemo(
    () => filterStories(category, deferred),
    [category, deferred],
  );
  const render = useCallback(
    ({ item, index }: { item: Story; index: number }) => (
      <StoryCard story={item} featured={!hasFilters && index === 0} />
    ),
    [hasFilters],
  );
  return (
    <SafeAreaView
      edges={
        skipBottomSafeArea ? ["left", "right"] : ["bottom", "left", "right"]
      }
      style={css.list}
    >
      <FlatList
        data={data}
        keyExtractor={(s) => s.id}
        renderItem={render}
        style={css.list}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[css.container, css.listContainer]}
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={css.listHeader}>
            <View style={[css.search, searchFocused && css.searchFocused]}>
              <Search
                size={17}
                color={
                  searchFocused
                    ? amberCellar.colors.primary
                    : amberCellar.colors.outline
                }
              />
              <TextInput
                ref={searchRef}
                accessibilityLabel="제목과 소개로 검색"
                placeholder="제목과 소개로 검색"
                placeholderTextColor={amberCellar.colors.outline}
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                maxLength={100}
                style={[
                  css.input,
                  Platform.OS === "web" ? { outlineWidth: 0 } : null,
                ]}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                selectionColor={amberCellar.colors.primary}
                underlineColorAndroid="transparent"
                clearButtonMode="never"
              />
              {query.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="검색어 지우기"
                  onPress={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  style={({ pressed }) => [
                    css.clearSearch,
                    pressed && css.controlPressed,
                  ]}
                >
                  <X size={16} color={amberCellar.colors.onSurface} />
                </Pressable>
              ) : null}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={css.tabs}
              contentContainerStyle={css.tabContent}
              keyboardShouldPersistTaps="handled"
            >
              <SlidingPillContainer
                accessibilityRole="tablist"
                accessibilityLabel="칼럼 분류"
                activeRect={categorySeg.activeRect}
                testID="editorial-category-sliding-thumb"
                style={{ gap: 8 }}
              >
                {categories.map((c) => {
                  const selected = category === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onLayout={categorySeg.onSegmentLayout(c.id)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      onPress={() => setCategory(c.id)}
                      style={({ pressed }) => [
                        css.tab,
                        selected &&
                          (categorySeg.hasThumb
                            ? {
                                backgroundColor: "transparent",
                                borderColor: "transparent",
                              }
                            : css.selected),
                        pressed && css.controlPressed,
                      ]}
                    >
                      <Text style={[css.tabText, selected && css.selectedText]}>
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </SlidingPillContainer>
            </ScrollView>
            <View style={css.resultBar}>
              <Text accessibilityLiveRegion="polite" style={css.resultCount}>
                {query !== deferred
                  ? "검색 중…"
                  : `${deferred.trim() ? "검색 결과" : categoryLabel} · ${data.length}편`}
              </Text>
              {hasFilters ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="검색과 분류 초기화"
                  onPress={resetFilters}
                  style={({ pressed }) => [
                    css.reset,
                    pressed && css.controlPressed,
                  ]}
                >
                  <Text style={css.resetText}>초기화</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={css.empty}>
            <Search size={28} color={amberCellar.colors.outline} />
            <Text style={css.emptyTitle}>일치하는 칼럼이 없어요</Text>
            <Text style={css.emptyDescription}>
              검색어를 짧게 바꾸거나 다른 분류를 선택해 보세요.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={resetFilters}
              style={({ pressed }) => [
                css.emptyAction,
                pressed && css.controlPressed,
              ]}
            >
              <Text style={css.selectedText}>전체 칼럼 보기</Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function ImageBlock({ block }: { block: Block }) {
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={css.figure}>
      <Modal
        visible={expanded}
        onRequestClose={() => setExpanded(false)}
        animationType="fade"
      >
        <SafeAreaView style={css.modalScreen}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingHorizontal: 16,
              paddingVertical: 10,
              backgroundColor: amberCellar.colors.surfaceLowest,
              borderBottomWidth: 1,
              borderBottomColor: "#53443833",
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                fontFamily: "NaviSansMedium",
                fontSize: 14,
                lineHeight: 20,
                color: amberCellar.colors.onSurface,
              }}
            >
              {block.caption ?? block.alt ?? "이미지 확대"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="이미지 닫기"
              onPress={() => setExpanded(false)}
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                borderRadius: 12,
                borderCurve: "continuous",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : amberCellar.colors.surfaceContainer,
                borderWidth: 1,
                borderColor: "#53443855",
              })}
            >
              <X size={19} color={amberCellar.colors.onSurface} />
            </Pressable>
          </View>
          <ScrollView
            maximumZoomScale={4}
            minimumZoomScale={1}
            contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          >
            <Image
              source={editorialImages[block.src!]}
              accessibilityLabel={block.alt}
              contentFit="contain"
              style={{ flex: 1, minHeight: 400 }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${block.alt}, 크게 보기`}
        onPress={() => setExpanded(true)}
        style={css.figureFrame}
      >
        <Image
          source={editorialImages[block.src!]}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel={block.alt}
          style={{
            width: "100%",
            aspectRatio: (block.width ?? 1) / (block.height ?? 1),
          }}
          onError={() => setFailed(true)}
        />
        <View style={css.imageAction}>
          <ZoomIn color={amberCellar.colors.onSurface} size={13} />
          <Text style={css.imageActionText}>확대 보기</Text>
        </View>
      </Pressable>
      {failed ? (
        <Text style={css.meta}>
          이미지를 불러오지 못했습니다. 연결 상태를 확인해 주세요.
        </Text>
      ) : null}
      {block.caption ? <Text style={css.caption}>{block.caption}</Text> : null}
    </View>
  );
}

export function StoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width, fontScale } = useWindowDimensions();
  const stackFooterButtons = shouldStackCompactRow(width, fontScale);
  const story = findStory(slug);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string, number>>({});
  const bodyOffsetY = useRef(0);
  const articleOffsetY = useRef(0);
  const [toc, setToc] = useState(false);
  const [shareError, setShareError] = useState("");
  const [resume, setResume] = useState(0);
  const [progress, setProgress] = useState(0);
  const [heroCoverFailed, setHeroCoverFailed] = useState(false);
  const readingKey = `editorial-position-${slug}`;
  useEffect(() => {
    let active = true;
    void storage
      .get(readingKey)
      .then((value) => {
        const position = Number(value);
        if (active)
          setResume(Number.isFinite(position) && position > 300 ? position : 0);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [readingKey]);
  const savePosition = (position: number) => {
    void storage
      .set(readingKey, String(Math.max(0, Math.round(position))))
      .catch(() => undefined);
  };
  if (!story)
    return (
      <View style={[css.list, css.container]}>
        <Stack.Screen options={{ headerTitle: "칼럼을 찾을 수 없습니다" }} />
        <EditorialEyebrow>NOT FOUND</EditorialEyebrow>
        <Text style={css.title}>이야기를 찾을 수 없어요.</Text>
        <Link href="/stories" style={css.accent}>
          목록으로 돌아가기
        </Link>
      </View>
    );
  const heroCover = story.cover ? editorialImages[story.cover] : undefined;
  const hasHeroCover = Boolean(heroCover && !heroCoverFailed);
  const handleShare = () => {
    setShareError("");
    void Share.share({
      title: story.title,
      message: `${story.title}\n${createURL(`/stories/${story.slug}`)}`,
      url: createURL(`/stories/${story.slug}`),
    }).catch(() =>
      setShareError("공유를 열지 못했습니다. 다시 시도해 주세요."),
    );
  };
  return (
    <View style={css.list}>
      <Stack.Screen options={{ headerTitle: story.categoryLabel }} />
      <View style={css.progressTrack} pointerEvents="none">
        <View
          style={[
            css.progressFill,
            { width: `${Math.round(progress * 100)}%` },
          ]}
        />
      </View>
      <ScrollView
        ref={scroll}
        style={css.list}
        scrollEventThrottle={32}
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          const scrollable = Math.max(
            1,
            contentSize.height - layoutMeasurement.height,
          );
          setProgress(Math.max(0, Math.min(1, contentOffset.y / scrollable)));
        }}
        onScrollEndDrag={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        onMomentumScrollEnd={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={css.readerContainer}
      >
        {hasHeroCover ? (
          <View style={css.readerHero}>
            <Image
              source={heroCover}
              contentFit="cover"
              cachePolicy="memory-disk"
              onError={() => setHeroCoverFailed(true)}
              style={css.readerHeroImage}
            />
            <LinearGradient
              pointerEvents="none"
              colors={["#1313131a", "#1313138c", "#131313"]}
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}

        <View
          style={[css.readerBody, hasHeroCover && css.readerBodyOverlap]}
          onLayout={(e) => {
            bodyOffsetY.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={css.readerTopMeta}>
            <Badge label={story.categoryLabel} tone="primary" />
            <Text style={css.readerMinutes}>
              읽기 {story.readingMinutes}분
              {story.status === "draft" ? " · 검토 중 원고" : ""}
            </Text>
          </View>

          <Text accessibilityRole="header" style={css.title}>
            {story.title}
          </Text>
          <Text style={css.readerDescription}>{story.description}</Text>

          <View style={css.readerBylineRow}>
            <EditorialEyebrow>WHISKYNAVI EDITORIAL</EditorialEyebrow>
            <Link href="/stories" style={css.back}>
              전체 이야기
            </Link>
          </View>

          {resume > 0 ? (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [
                css.resumeBanner,
                pressed && css.controlPressed,
              ]}
              onPress={() =>
                scroll.current?.scrollTo({ y: resume, animated: false })
              }
            >
              <View style={css.resumeLeft}>
                <Bookmark size={17} color={amberCellar.colors.secondary} />
                <Text style={css.resumeText}>읽던 곳부터 이어 읽기</Text>
              </View>
              <Text style={css.resumeAction}>이동</Text>
            </Pressable>
          ) : null}

          {story.toc.length > 0 ? (
            <View style={css.tocCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: toc }}
                aria-expanded={toc}
                onPress={() => setToc(!toc)}
                style={[css.tool, css.between, css.tocTrigger]}
              >
                <Text style={css.tocTitle}>
                  이 글의 순서 · {story.toc.length}개 주제
                </Text>
                <DisclosureIndicator expanded={toc}>
                  <ChevronDown size={18} color={amberCellar.colors.secondary} />
                </DisclosureIndicator>
              </Pressable>
              <AnimatedDisclosure expanded={toc}>
                <View style={css.toc}>
                  {story.toc.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={item.title}
                      onPress={() =>
                        scroll.current?.scrollTo({
                          y:
                            bodyOffsetY.current +
                            articleOffsetY.current +
                            (positions.current[item.id] ?? 0),
                          animated: false,
                        })
                      }
                      style={({ pressed }) => [
                        css.tocItem,
                        pressed && css.controlPressed,
                      ]}
                    >
                      <Text
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        aria-hidden
                        style={css.tocNumber}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </Text>
                      <Text style={css.tocItemText}>{item.title}</Text>
                    </Pressable>
                  ))}
                </View>
              </AnimatedDisclosure>
            </View>
          ) : null}

          <View
            style={css.articleContent}
            onLayout={(e) => {
              articleOffsetY.current = e.nativeEvent.layout.y;
            }}
          >
            {story.blocks.map((block, i) => (
              <View
                key={i}
                onLayout={(e) => {
                  if (block.id)
                    positions.current[block.id] = e.nativeEvent.layout.y;
                }}
                style={css.block}
              >
                {block.type === "heading" ? (
                  <Text accessibilityRole="header" style={css.heading}>
                    {block.text}
                  </Text>
                ) : block.type === "image" ? (
                  <ImageBlock block={block} />
                ) : block.type === "missing" ? (
                  <Text style={css.meta}>{block.text}</Text>
                ) : block.type === "list" ? (
                  <StoryMarkup
                    html={`<ol>${block.items?.map((t) => `<li>${t}</li>`).join("")}</ol>`}
                  />
                ) : (
                  <StoryMarkup html={block.html ?? ""} />
                )}
              </View>
            ))}
          </View>

          <View style={css.end}>
            <View
              style={[
                css.footerButtons,
                stackFooterButtons && css.footerButtonsStacked,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onPress={handleShare}
                style={({ pressed }) => [
                  css.footerPrimaryPill,
                  !stackFooterButtons && css.footerButtonInline,
                  pressed && css.controlPressed,
                ]}
              >
                <Share2
                  size={16}
                  color={amberCellar.colors.onPrimaryContainer}
                />
                <Text
                  numberOfLines={stackFooterButtons ? undefined : 1}
                  style={css.footerPrimaryText}
                >
                  이야기 공유
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  scroll.current?.scrollTo({ y: 0, animated: false })
                }
                style={({ pressed }) => [
                  css.footerPill,
                  !stackFooterButtons && css.footerButtonInline,
                  pressed && css.controlPressed,
                ]}
              >
                <ArrowUp size={16} color={amberCellar.colors.onSurface} />
                <Text
                  numberOfLines={stackFooterButtons ? undefined : 1}
                  style={css.footerPillText}
                >
                  맨 위로
                </Text>
              </Pressable>
            </View>
            <Link href="/stories" style={css.endLink}>
              다음 이야기 찾아보기
            </Link>
            {shareError ? (
              <Text accessibilityRole="alert" style={css.shareError}>
                {shareError}
              </Text>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const css = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: amberCellar.colors.surface,
  },
  container: {
    padding: 20,
    paddingBottom: 64,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  listHeader: {
    gap: 10,
    paddingBottom: 8,
  },
  title: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 25,
    lineHeight: 34,
    color: amberCellar.colors.onSurface,
    marginBottom: 10,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#53443855",
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    paddingLeft: 16,
    paddingRight: 6,
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  searchFocused: {
    borderColor: amberCellar.colors.primaryContainer,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  clearSearch: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: amberCellar.radii.pill,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    color: amberCellar.colors.onSurface,
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    minHeight: 42,
  },
  tabs: {},
  tabContent: { gap: 8, paddingVertical: 2 },
  tab: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    minHeight: 36,
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  selected: {
    borderColor: "#ffb87740",
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  selectedText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onPrimaryContainer,
  },
  tabText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  controlPressed: { opacity: 0.72 },
  accent: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.primary,
  },
  resultBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 28,
    paddingHorizontal: 2,
  },
  resultCount: {
    flex: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  reset: {
    minHeight: 32,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  resetText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
    textDecorationLine: "underline",
  },
  heroCard: {
    marginBottom: 14,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  heroMediaFrame: {
    width: "100%",
    minHeight: 212,
    position: "relative",
    justifyContent: "space-between",
    gap: 16,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  heroCover: {
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  featuredPillWrap: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  featuredPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: "#131313c4",
    borderWidth: 1,
    borderColor: "#e0c29133",
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexShrink: 1,
  },
  featuredPillText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: amberCellar.colors.secondary,
  },
  heroOverlayBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 5,
  },
  heroFallbackBody: {
    padding: 18,
    gap: 8,
  },
  heroFallbackTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 20,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
  },
  heroDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  heroMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
    paddingTop: 2,
    ...tabularNums,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 14,
    padding: 12,
    marginBottom: 12,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  thumbFrame: {
    width: 96,
    height: 96,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    flexShrink: 0,
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  rowTop: {
    gap: 3,
  },
  rowCategory: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    color: amberCellar.colors.primary,
  },
  rowTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  rowDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: amberCellar.colors.onSurfaceVariant,
  },
  rowFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 6,
  },
  meta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    flexShrink: 1,
    ...tabularNums,
  },
  empty: {
    paddingVertical: 36,
    paddingHorizontal: 24,
    gap: 14,
    alignItems: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderWidth: 1,
    borderColor: "#53443840",
  },
  emptyTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  emptyDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  emptyAction: {
    minHeight: 44,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
    justifyContent: "center",
    marginTop: 4,
  },
  progressTrack: {
    height: 2,
    width: "100%",
    backgroundColor: "#2a2a2a99",
  },
  progressFill: {
    height: "100%",
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  readerContainer: {
    paddingBottom: 64,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  readerHero: {
    width: "100%",
    aspectRatio: 4 / 3,
    position: "relative",
    backgroundColor: amberCellar.colors.surfaceLowest,
    overflow: "hidden",
  },
  readerHeroImage: {
    width: "100%",
    height: "100%",
  },
  readerBody: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  readerBodyOverlap: {
    marginTop: -68,
    paddingTop: 8,
  },
  readerTopMeta: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    rowGap: 6,
    marginBottom: 12,
  },
  readerMinutes: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
    flexShrink: 1,
    ...tabularNums,
  },
  readerDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14.5,
    lineHeight: 23,
    color: amberCellar.colors.onSurfaceVariant,
    marginBottom: 14,
  },
  readerBylineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    rowGap: 4,
    marginBottom: 20,
  },
  back: {
    color: amberCellar.colors.primary,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    paddingVertical: 4,
  },
  resumeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 22,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c2914d",
  },
  resumeLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  resumeText: {
    flex: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  resumeAction: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.primaryContainer,
  },
  tocCard: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    marginBottom: 22,
    overflow: "hidden",
  },
  tocTrigger: {
    paddingHorizontal: 16,
  },
  tocTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  toc: {
    borderTopWidth: 1,
    borderTopColor: "#53443833",
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  tocItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 42,
    paddingVertical: 7,
  },
  tocNumber: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    color: amberCellar.colors.primaryContainer,
    ...tabularNums,
  },
  tocItemText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  articleContent: {
    gap: 4,
  },
  tool: { minHeight: 46, paddingVertical: 11, justifyContent: "center" },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  block: { marginBottom: 12 },
  heading: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.secondary,
    marginTop: 24,
    marginBottom: 4,
  },
  figure: { marginVertical: 14 },
  figureFrame: {
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443866",
  },
  caption: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12.5,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
    marginTop: 10,
  },
  imageAction: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#131313cc",
    borderWidth: 1,
    borderColor: "#53443880",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: amberCellar.radii.pill,
  },
  imageActionText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.onSurface,
  },
  modalScreen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 60,
    paddingBottom: 40,
  },
  modalClose: {
    padding: 20,
    alignSelf: "flex-end",
  },
  end: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#5344384d",
    gap: 14,
  },
  footerButtons: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  footerButtonsStacked: {
    flexDirection: "column",
  },
  footerButtonInline: {
    flex: 1,
  },
  footerPrimaryPill: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerPrimaryText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 18,
    color: amberCellar.colors.onPrimaryContainer,
    flexShrink: 1,
    textAlign: "center",
  },
  footerPill: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443866",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerPillText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
    flexShrink: 1,
    textAlign: "center",
  },
  endLink: {
    color: amberCellar.colors.secondary,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    paddingVertical: 4,
    alignSelf: "center",
  },
  shareError: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.error,
    textAlign: "center",
  },
});
