import {
  AnimatedDisclosure,
  DisclosureIndicator,
} from "@/components/native/disclosure";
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
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, Stack, useLocalSearchParams } from "expo-router";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  X,
  Search,
  Share2,
} from "lucide-react-native";
import { Badge, EditorialEyebrow, colors } from "@/components/native/ui";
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
  return (
    <Link
      href={{ pathname: "/stories/[slug]", params: { slug: story.slug } }}
      asChild
    >
      <Pressable
        testID={`story-card-${story.slug}`}
        style={({ pressed }) => [
          css.card,
          featured && css.heroCard,
          pressed && css.cardPressed,
        ]}
        accessibilityRole="link"
      >
        {cover && !coverFailed ? (
          <View style={css.mediaFrame}>
            <Image
              testID="story-cover"
              source={cover}
              onError={() => setCoverFailed(true)}
              contentFit="cover"
              cachePolicy="memory-disk"
              recyclingKey={story.id}
              style={featured ? css.heroCover : css.cover}
            />
            <LinearGradient
              pointerEvents="none"
              colors={
                featured
                  ? ["#13131300", "#13131380", "#1c1b1b"]
                  : ["#13131300", "#1c1b1b88"]
              }
              style={css.coverGradient}
            />
            {featured ? (
              <View style={css.featuredPillWrap} pointerEvents="none">
                <View style={css.featuredPill}>
                  <Text style={css.featuredPillText}>FEATURED</Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[css.placeholder, featured && css.heroPlaceholder]}>
            <BookOpen color={amberCellar.colors.outline} size={22} />
            {featured ? (
              <View style={css.featuredPill}>
                <Text style={css.featuredPillText}>FEATURED</Text>
              </View>
            ) : null}
          </View>
        )}
        <View
          testID="story-body"
          style={[css.cardBody, featured && css.heroBody]}
        >
          <View style={css.cardTopMeta}>
            <Badge
              label={story.categoryLabel}
              tone={featured ? "secondary" : "neutral"}
            />
            <View style={css.readingTimeRow}>
              <Clock size={12} color={amberCellar.colors.outline} />
              <Text style={css.meta}>
                약 {story.readingMinutes}분
                {story.status === "draft" ? " · 검토 중" : ""}
              </Text>
            </View>
          </View>
          <Text style={[css.cardTitle, featured && css.heroTitle]}>
            {story.title}
          </Text>
          <Text style={css.cardDescription} numberOfLines={2}>
            {story.description || "다음 이야기를 준비하고 있습니다."}
          </Text>
          <View style={css.cardFooter}>
            <Text style={featured ? css.heroReadCta : css.readCta}>
              {featured ? "이달의 칼럼 읽기" : "이야기 읽기"}
            </Text>
            <ChevronRight
              size={18}
              color={
                featured
                  ? amberCellar.colors.primary
                  : amberCellar.colors.outline
              }
            />
          </View>
        </View>
      </Pressable>
    </Link>
  );
});

export function StoriesScreen() {
  const [category, setCategory] = useState("all");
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
    <>
      <FlatList
        data={data}
        keyExtractor={(s) => s.id}
        renderItem={render}
        style={css.list}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[css.container, css.listContainer]}
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View>
            <View style={css.listIntro}>
              <EditorialEyebrow>EDITORIAL JOURNAL</EditorialEyebrow>
              <Text
                accessibilityRole="header"
                style={[css.title, css.listTitle]}
              >
                칼럼
              </Text>
              <Text style={css.description}>
                위스키를 만드는 사람과 장소, 그리고 한 잔에 담긴 생각들.
              </Text>
            </View>
            <View style={[css.search, searchFocused && css.searchFocused]}>
              <Search
                size={18}
                color={
                  searchFocused
                    ? amberCellar.colors.primary
                    : amberCellar.colors.outline
                }
              />
              <TextInput
                ref={searchRef}
                accessibilityLabel="제목과 소개로 검색"
                placeholder="제목, 소개로 칼럼 검색"
                placeholderTextColor={amberCellar.colors.outline}
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                maxLength={100}
                style={css.input}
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
                  <X size={18} color={amberCellar.colors.onSurface} />
                </Pressable>
              ) : null}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={css.tabs}
              contentContainerStyle={css.tabContent}
              keyboardShouldPersistTaps="handled"
              accessibilityRole="tablist"
              accessibilityLabel="칼럼 분류"
            >
              {categories.map((c) => {
                const selected = category === c.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => setCategory(c.id)}
                    style={({ pressed }) => [
                      css.tab,
                      selected && css.selected,
                      pressed && css.controlPressed,
                    ]}
                  >
                    <Text style={[css.tabText, selected && css.selectedText]}>
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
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
    </>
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
        animationType="none"
      >
        <View style={css.modalScreen}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="이미지 닫기"
            onPress={() => setExpanded(false)}
            style={css.modalClose}
          >
            <Text style={css.accent}>닫기</Text>
          </Pressable>
          <ScrollView
            maximumZoomScale={4}
            minimumZoomScale={1}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <Image
              source={editorialImages[block.src!]}
              accessibilityLabel={block.alt}
              contentFit="contain"
              style={{ flex: 1, minHeight: 400 }}
            />
          </ScrollView>
        </View>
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
          <ArrowUpRight color={amberCellar.colors.secondary} size={14} />
          <Text style={css.imageActionText}>크게 보기</Text>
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
  const story = findStory(slug);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string, number>>({});
  const bodyOffsetY = useRef(0);
  const articleOffsetY = useRef(0);
  const [toc, setToc] = useState(false);
  const [shareError, setShareError] = useState("");
  const [resume, setResume] = useState(0);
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
    <>
      <Stack.Screen options={{ headerTitle: story.categoryLabel }} />
      <ScrollView
        ref={scroll}
        style={css.list}
        onScrollEndDrag={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        onMomentumScrollEnd={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={css.readerContainer}
      >
        {heroCover && !heroCoverFailed ? (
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
              colors={["#13131333", "#13131377", "#131313"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={css.readerHeroOverlay}>
              <View style={css.readerHeroMeta}>
                <Badge label={story.categoryLabel} tone="secondary" />
                <View style={css.readingTimeRow}>
                  <Clock size={12} color={amberCellar.colors.secondary} />
                  <Text style={css.readerHeroMinutes}>
                    약 {story.readingMinutes}분
                    {story.status === "draft" ? " · 검토 중 원고" : ""}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ) : null}

        <View
          style={css.readerBody}
          onLayout={(e) => {
            bodyOffsetY.current = e.nativeEvent.layout.y;
          }}
        >
          <Link href="/stories" style={css.back}>
            전체 이야기
          </Link>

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
              <BookOpen size={16} color={amberCellar.colors.secondary} />
              <Text style={css.resumeText}>읽던 곳부터 이어 읽기</Text>
              <ChevronRight size={16} color={amberCellar.colors.secondary} />
            </Pressable>
          ) : null}

          {!heroCover || heroCoverFailed ? (
            <View style={css.readerFallbackMeta}>
              <Badge label={story.categoryLabel} tone="secondary" />
              <Text style={css.meta}>
                약 {story.readingMinutes}분
                {story.status === "draft" ? " · 검토 중 원고" : ""}
              </Text>
            </View>
          ) : null}

          <Text accessibilityRole="header" style={css.title}>
            {story.title}
          </Text>
          <Text style={css.readerDescription}>{story.description}</Text>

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
                  <View style={css.headingWrap}>
                    <View style={css.headingAccent} />
                    <Text accessibilityRole="header" style={css.heading}>
                      {block.text}
                    </Text>
                  </View>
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
            <EditorialEyebrow>WHISKYNAVI EDITORIAL</EditorialEyebrow>
            <Text style={css.endTitle}>한 잔을 더 깊이 이해하는 시간.</Text>
            <Link href="/stories" style={css.endLink}>
              다음 이야기 찾아보기
            </Link>
            <View style={css.footerButtons}>
              <Pressable
                accessibilityRole="button"
                onPress={handleShare}
                style={({ pressed }) => [
                  css.footerPill,
                  pressed && css.controlPressed,
                ]}
              >
                <Share2 size={16} color={amberCellar.colors.secondary} />
                <Text style={css.footerPillText}>이야기 공유</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  scroll.current?.scrollTo({ y: 0, animated: false })
                }
                style={({ pressed }) => [
                  css.footerPill,
                  pressed && css.controlPressed,
                ]}
              >
                <ArrowUp
                  size={16}
                  color={amberCellar.colors.onSurfaceVariant}
                />
                <Text style={css.footerPillText}>맨 위로</Text>
              </Pressable>
            </View>
            {shareError ? (
              <Text accessibilityRole="alert" style={css.shareError}>
                {shareError}
              </Text>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </>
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
    paddingTop: 18,
  },
  listIntro: {
    gap: 6,
  },
  title: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 28,
    lineHeight: 39,
    color: amberCellar.colors.onSurface,
    marginBottom: 14,
  },
  listTitle: {
    marginBottom: 2,
  },
  description: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 15,
    lineHeight: 24,
    color: amberCellar.colors.onSurfaceVariant,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    paddingLeft: 16,
    paddingRight: 4,
    marginTop: 18,
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  searchFocused: {
    borderColor: amberCellar.colors.primaryContainer,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  clearSearch: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 13,
    color: amberCellar.colors.onSurface,
    fontFamily: amberCellar.fonts.body,
    fontSize: 15,
    minHeight: 48,
  },
  tabs: { marginTop: 14 },
  tabContent: { gap: 8 },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    minHeight: 42,
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  selected: {
    borderColor: "#ffb87740",
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  selectedText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onPrimaryContainer,
  },
  tabText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 19,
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
    gap: 12,
    minHeight: 52,
    paddingVertical: 6,
  },
  resultCount: {
    flex: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  reset: {
    minHeight: 44,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  resetText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
    textDecorationLine: "underline",
  },
  card: {
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  heroCard: {
    marginBottom: 22,
    borderRadius: amberCellar.radii.xl,
    borderColor: "#d98a3c44",
  },
  cardPressed: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderColor: amberCellar.colors.subtleBorder,
  },
  mediaFrame: {
    width: "100%",
    position: "relative",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  heroCover: {
    width: "100%",
    aspectRatio: 1.6,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  cover: {
    width: "100%",
    aspectRatio: 1.85,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  coverGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "58%",
  },
  featuredPillWrap: {
    position: "absolute",
    top: 14,
    left: 14,
  },
  featuredPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.secondary,
  },
  featuredPillText: {
    fontFamily: amberCellar.fonts.display,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: amberCellar.colors.onSecondary,
  },
  placeholder: {
    width: "100%",
    paddingHorizontal: 18,
    paddingTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroPlaceholder: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  cardBody: {
    width: "100%",
    padding: 18,
    gap: 10,
  },
  heroBody: {
    padding: 20,
    gap: 11,
  },
  cardTopMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  readingTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  cardTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 19,
    lineHeight: 27,
    color: amberCellar.colors.onSurface,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 31,
  },
  cardDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurfaceVariant,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#53443833",
    paddingTop: 12,
    marginTop: 2,
  },
  readCta: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  heroReadCta: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.primary,
  },
  meta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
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
    minHeight: 46,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
    justifyContent: "center",
    marginTop: 4,
  },
  readerContainer: {
    paddingBottom: 72,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  readerHero: {
    width: "100%",
    aspectRatio: 1.5,
    position: "relative",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  readerHeroImage: {
    width: "100%",
    height: "100%",
  },
  readerHeroOverlay: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 16,
  },
  readerHeroMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  readerHeroMinutes: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  readerBody: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  readerFallbackMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  readerDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 16,
    lineHeight: 26,
    color: amberCellar.colors.onSurfaceVariant,
    marginBottom: 22,
  },
  back: {
    color: amberCellar.colors.primary,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    paddingVertical: 10,
    marginBottom: 8,
    alignSelf: "flex-start",
  },
  resumeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 18,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c2914d",
  },
  resumeText: {
    flex: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
  },
  tocCard: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    marginBottom: 24,
    overflow: "hidden",
  },
  tocTrigger: {
    paddingHorizontal: 16,
  },
  tocTitle: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  toc: {
    borderTopWidth: 1,
    borderTopColor: "#53443833",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tocItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingVertical: 8,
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
    fontSize: 14,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
  },
  articleContent: {
    gap: 4,
  },
  tool: { minHeight: 48, paddingVertical: 12, justifyContent: "center" },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  block: { marginBottom: 14 },
  headingWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 34,
    paddingTop: 22,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    marginBottom: 8,
  },
  headingAccent: {
    width: 3,
    height: 22,
    marginTop: 5,
    borderRadius: 2,
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  heading: {
    flex: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 22,
    lineHeight: 32,
    color: amberCellar.colors.secondary,
  },
  figure: { marginVertical: 16 },
  figureFrame: {
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
  },
  caption: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 21,
    color: amberCellar.colors.outline,
    textAlign: "center",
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
    borderColor: "#53443866",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: amberCellar.radii.pill,
  },
  imageActionText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 16,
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
    marginTop: 36,
    padding: 20,
    gap: 12,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
  },
  endTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.onSurface,
  },
  endLink: {
    color: amberCellar.colors.primary,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  footerButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  footerPill: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerPillText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  shareError: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.error,
  },
});
