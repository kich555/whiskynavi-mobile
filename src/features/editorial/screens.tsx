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
import { Link, Stack, useLocalSearchParams } from "expo-router";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  X,
  Search,
  Share2,
} from "lucide-react-native";
import { colors } from "@/components/native/ui";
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
const StoryCard = memo(function StoryCard({ story }: { story: Story }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = story.cover ? editorialImages[story.cover] : undefined;
  return (
    <Link
      href={{ pathname: "/stories/[slug]", params: { slug: story.slug } }}
      asChild
    >
      <Pressable
        testID={`story-card-${story.slug}`}
        style={({ pressed }) => [css.card, pressed && css.cardPressed]}
        accessibilityRole="link"
      >
        {cover && !coverFailed ? (
          <Image
            testID="story-cover"
            source={cover}
            onError={() => setCoverFailed(true)}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={story.id}
            style={css.cover}
          />
        ) : (
          <View style={css.placeholder}>
            <BookOpen color={colors.muted} size={24} />
          </View>
        )}
        <View testID="story-body" style={css.cardBody}>
          <Text style={css.cardTitle}>{story.title}</Text>
          <Text style={css.cardDescription} numberOfLines={2}>
            {story.description || "다음 이야기를 준비하고 있습니다."}
          </Text>
          <View style={css.cardFooter}>
            <View style={css.cardMetadata}>
              <Text style={css.categoryLabel}>{story.categoryLabel}</Text>
              <Text style={css.meta}>
                약 {story.readingMinutes}분
                {story.status === "draft" ? " · 검토 중" : ""}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.muted} />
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
    ({ item }: { item: Story }) => <StoryCard story={item} />,
    [],
  );
  return (
    <>
      <FlatList
        data={data}
        keyExtractor={(s) => s.id}
        renderItem={render}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[css.container, css.listContainer]}
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View>
            <Text accessibilityRole="header" style={[css.title, css.listTitle]}>
              칼럼
            </Text>
            <Text style={css.description}>
              위스키를 만드는 사람과 장소, 그리고 한 잔에 담긴 생각들.
            </Text>
            <View style={[css.search, searchFocused && css.searchFocused]}>
              <Search
                size={20}
                color={searchFocused ? colors.text : colors.muted}
              />
              <TextInput
                ref={searchRef}
                accessibilityLabel="제목과 소개로 검색"
                placeholder="제목, 소개로 칼럼 검색"
                placeholderTextColor={colors.muted}
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                maxLength={100}
                style={css.input}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                selectionColor={colors.text}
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
                  <X size={18} color={colors.text} />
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
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: category === c.id }}
                  onPress={() => setCategory(c.id)}
                  style={({ pressed }) => [
                    css.tab,
                    category === c.id && css.selected,
                    pressed && css.controlPressed,
                  ]}
                >
                  <Text
                    style={[css.tabText, category === c.id && css.selectedText]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ))}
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
            <Search size={28} color={colors.muted} />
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
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
            paddingTop: 60,
            paddingBottom: 40,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="이미지 닫기"
            onPress={() => setExpanded(false)}
            style={{ padding: 20 }}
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
          <ArrowUpRight color="white" size={14} />
          <Text style={css.meta}>크게 보기</Text>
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
  const [toc, setToc] = useState(false);
  const [shareError, setShareError] = useState("");
  const [resume, setResume] = useState(0);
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
      <View style={css.container}>
        <Stack.Screen options={{ headerTitle: "칼럼을 찾을 수 없습니다" }} />
        <Text style={css.title}>이야기를 찾을 수 없어요.</Text>
        <Link href="/stories" style={css.accent}>
          목록으로 돌아가기
        </Link>
      </View>
    );
  return (
    <>
      <Stack.Screen options={{ headerTitle: story.categoryLabel }} />
      <ScrollView
        ref={scroll}
        onScrollEndDrag={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        onMomentumScrollEnd={(event) =>
          savePosition(event.nativeEvent.contentOffset.y)
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={css.container}
      >
        {resume > 0 && (
          <Pressable
            accessibilityRole="button"
            style={css.tool}
            onPress={() =>
              scroll.current?.scrollTo({ y: resume, animated: false })
            }
          >
            <Text style={css.accent}>읽던 곳부터 이어 읽기</Text>
          </Pressable>
        )}
        <Link href="/stories" style={css.back}>
          전체 이야기
        </Link>
        <Text accessibilityRole="header" style={css.title}>
          {story.title}
        </Text>
        <Text style={css.description}>{story.description}</Text>
        <Text style={css.count}>
          {story.categoryLabel} · 약 {story.readingMinutes}분
          {story.status === "draft" ? " · 검토 중 원고" : ""}
        </Text>
        {story.toc.length > 0 ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: toc }}
              aria-expanded={toc}
              onPress={() => setToc(!toc)}
              style={[css.tool, css.between]}
            >
              <Text style={css.tabText}>
                이 글의 순서 · {story.toc.length}개 주제
              </Text>
              <DisclosureIndicator expanded={toc}>
                <ChevronDown size={20} color={colors.muted} />
              </DisclosureIndicator>
            </Pressable>
            <AnimatedDisclosure expanded={toc}>
              <View style={css.toc}>
                {story.toc.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() =>
                      scroll.current?.scrollTo({
                        y: positions.current[item.id] ?? 0,
                        animated: false,
                      })
                    }
                    style={css.tool}
                  >
                    <Text style={css.description}>{item.title}</Text>
                  </Pressable>
                ))}
              </View>
            </AnimatedDisclosure>
          </>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void Share.share({
              title: story.title,
              message: `${story.title}\n${createURL(`/stories/${story.slug}`)}`,
              url: createURL(`/stories/${story.slug}`),
            }).catch(() =>
              setShareError("공유를 열지 못했습니다. 다시 시도해 주세요."),
            );
          }}
          style={[css.tool, css.share]}
        >
          <Share2 size={18} color={colors.muted} />
          <Text style={css.meta}>이야기 공유</Text>
        </Pressable>
        {shareError ? (
          <Text accessibilityRole="alert" style={css.meta}>
            {shareError}
          </Text>
        ) : null}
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
        <View style={css.end}>
          <Text style={css.cardTitle}>한 잔을 더 깊이 이해하는 시간.</Text>
          <Link href="/stories" style={css.back}>
            다음 이야기 찾아보기
          </Link>
          <Pressable
            accessibilityRole="button"
            onPress={() => scroll.current?.scrollTo({ y: 0, animated: false })}
            style={css.tool}
          >
            <Text style={css.meta}>맨 위로</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}
const css = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 64,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  title: {
    fontFamily: "NaviSansBold",
    fontSize: 30,
    lineHeight: 42,
    color: colors.text,
    marginBottom: 20,
  },
  description: {
    fontFamily: "NaviSans",
    fontSize: 16,
    lineHeight: 27,
    color: "#b9c1c4",
  },
  listContainer: { paddingHorizontal: 16, paddingTop: 24 },
  tabs: { marginTop: 16 },
  tabContent: { gap: 8 },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#526068",
    borderRadius: 24,
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.text, backgroundColor: colors.text },
  selectedText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 22,
    color: colors.background,
  },
  tabText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 22,
    color: "#b9c1c4",
  },
  controlPressed: { opacity: 0.7 },
  accent: { color: colors.accent },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#526068",
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 4,
    marginTop: 24,
    backgroundColor: colors.surface,
  },
  searchFocused: { borderColor: colors.text },
  clearSearch: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 14,
    color: colors.text,
    fontFamily: "NaviSans",
    fontSize: 16,
    minHeight: 48,
  },
  count: {
    color: colors.muted,
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 22,
    marginVertical: 24,
  },
  resultBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 8,
  },
  resultCount: {
    flex: 1,
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 22,
    color: "#b9c1c4",
  },
  reset: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  resetText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 22,
    color: colors.text,
    textDecorationLine: "underline",
  },
  listTitle: { marginBottom: 8 },
  card: {
    marginBottom: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "#526068",
    borderRadius: 16,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  cardPressed: { backgroundColor: "#344047", borderColor: "#adb5b8" },
  cardBody: { paddingTop: 20, gap: 12 },
  cardDescription: {
    fontFamily: "NaviSans",
    fontSize: 15,
    lineHeight: 24,
    color: "#b9c1c4",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 16,
    marginTop: 4,
  },
  cardMetadata: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 21,
    color: colors.text,
  },
  cover: {
    width: "100%",
    aspectRatio: 1.8,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  placeholder: { alignItems: "flex-start" },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  meta: {
    fontFamily: "NaviSans",
    fontSize: 13,
    lineHeight: 21,
    color: "#adb5b8",
  },
  cardTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 22,
    lineHeight: 32,
    color: colors.text,
  },
  empty: {
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 16,
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: colors.line,
  },
  emptyTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 20,
    lineHeight: 28,
    color: colors.text,
    textAlign: "center",
  },
  emptyDescription: {
    fontFamily: "NaviSans",
    fontSize: 15,
    lineHeight: 24,
    color: "#b9c1c4",
    textAlign: "center",
  },
  emptyAction: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.text,
    justifyContent: "center",
    marginTop: 8,
  },
  tool: { minHeight: 48, paddingVertical: 12, justifyContent: "center" },
  back: {
    color: colors.accent,
    fontFamily: "NaviSansMedium",
    fontSize: 15,
    lineHeight: 24,
    paddingVertical: 12,
    marginBottom: 16,
  },
  toc: { borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 12 },
  share: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
  },
  block: { marginBottom: 16 },
  heading: {
    fontFamily: "NaviSansBold",
    fontSize: 24,
    lineHeight: 34,
    color: colors.text,
    marginTop: 40,
    paddingTop: 24,
    borderTopWidth: 1,
    borderColor: colors.line,
    marginBottom: 12,
  },
  figure: { marginVertical: 16 },
  caption: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 23,
    color: "#adb5b8",
    textAlign: "center",
    marginTop: 12,
  },
  imageAction: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#161c21",
    padding: 8,
    borderRadius: 4,
  },
  end: {
    borderTopWidth: 1,
    borderColor: colors.line,
    paddingTop: 24,
    marginTop: 32,
  },
});
