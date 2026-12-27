import { AnimatedDisclosure } from "@/components/native/disclosure";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import { ComposeButton } from "./compose-button";
import { memo, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  Search,
  X,
} from "lucide-react-native";
import {
  getApiBoardsBoardid,
  getApiBoardsBoardidAnnouncements,
  getApiBoardsBoardidPosts,
  type PostResponse,
} from "@/apis/generated/api";
import {
  Badge,
  EditorialEyebrow,
  InfiniteList,
  Label,
  Loading,
  SurfaceLink,
  colors,
  useInsideNativeTabs,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { plainText } from "@/lib/content";
import { useInfiniteFeed } from "@/lib/infinite-feed";

type Board = "news" | "community";
type FeedItem = PostResponse & { scope?: string };

function itemPath(item: FeedItem, board: Board, notice: boolean) {
  if (!notice) return `/board/${board}/posts/${item.id}`;
  return item.scope === "GLOBAL"
    ? `/notices/${item.id}`
    : `/board/${board}/announcements/${item.id}`;
}

const FeedRow = memo(function FeedRow({
  item,
  board,
  notice,
}: {
  item: FeedItem;
  board: Board;
  notice: boolean;
}) {
  const preview = useMemo(
    () =>
      item.content ? plainText(item.content).replace(/\s+/g, " ").trim() : "",
    [item.content],
  );
  const author = item.authorNickname || (notice ? "위스키내비" : "작성자");
  const official = Boolean(item.authorAdmin || notice);
  const categoryLabel = notice ? "공지사항" : item.postType?.name || "이야기";
  const hasCounters = item.commentCount != null || item.viewCount != null;
  return (
    <SurfaceLink
      href={itemPath(item, board, notice)}
      testID={`board-row-${item.id}`}
      style={feed.card}
    >
      <View style={feed.topMeta}>
        <View style={feed.byline}>
          {official ? (
            <View style={[feed.avatar, feed.avatarOfficial]} accessible={false}>
              <Image
                source={require("../../../assets/images/brand-icon.png")}
                style={feed.avatarIcon}
                tintColor={amberCellar.colors.secondary}
                contentFit="contain"
                accessibilityElementsHidden
              />
            </View>
          ) : (
            <View style={feed.avatar} accessible={false}>
              <Text style={feed.initial}>{Array.from(author)[0]}</Text>
            </View>
          )}
          <Text
            style={[feed.author, official && feed.authorOfficial]}
            numberOfLines={1}
          >
            {author}
          </Text>
        </View>
        {item.createdAt ? (
          <Text style={feed.date}>
            {item.createdAt.slice(5, 10).replace("-", ".")}
          </Text>
        ) : null}
      </View>
      <Text style={feed.title}>{item.title}</Text>
      {preview ? (
        <Text
          testID={`board-preview-${item.id}`}
          numberOfLines={2}
          style={feed.preview}
        >
          {preview}
        </Text>
      ) : null}
      <View style={feed.footer}>
        <Badge label={categoryLabel} tone={notice ? "primary" : "neutral"} />
        {hasCounters ? (
          <View style={feed.counters}>
            {item.commentCount != null ? (
              <View style={feed.counter}>
                <MessageSquare
                  size={12}
                  color={
                    item.commentCount > 0
                      ? amberCellar.colors.primaryContainer
                      : amberCellar.colors.outline
                  }
                />
                <Text
                  style={[
                    feed.metricText,
                    item.commentCount > 0 && feed.metricAccent,
                  ]}
                >
                  댓글 {item.commentCount}
                </Text>
              </View>
            ) : null}
            {item.viewCount != null ? (
              <View style={feed.counter}>
                <Eye size={12} color={amberCellar.colors.outline} />
                <Text
                  accessibilityLabel={`조회 ${item.viewCount}회`}
                  style={feed.metricText}
                >
                  {item.viewCount.toLocaleString("ko-KR")}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </SurfaceLink>
  );
});

export function BoardScreen({ board }: { board: Board }) {
  const [keyword, setKeyword] = useState("");
  const insets = useSafeAreaInsets();
  const insideNativeTabs = useInsideNativeTabs();
  const composeBottom =
    insideNativeTabs && Platform.OS === "android" ? 0 : insets.bottom;
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [postTypeCode, setPostTypeCode] = useState<string>();
  const postTypeSeg = useSlidingSegments(postTypeCode ?? "all");
  const [resource, setResource] = useState<"posts" | "announcements">("posts");
  const searchButton = useRef<ComponentRef<typeof View>>(null);
  const info = useQuery({
    queryKey: ["board", board],
    queryFn: () => getApiBoardsBoardid(board),
  });
  const query = useInfiniteFeed<FeedItem>({
    queryKey: ["board-list", board, search, postTypeCode, resource],
    queryFn: async (page) =>
      resource === "announcements"
        ? (await getApiBoardsBoardidAnnouncements(board, { page, size: 20 }))
            .data
        : (
            await getApiBoardsBoardidPosts(board, {
              page,
              size: 20,
              keyword: search,
              postTypeCode,
              searchType: "TITLE",
              sort: ["createdAt,desc"],
            })
          ).data,
  });
  const announcements = useQuery({
    queryKey: ["pinned", board],
    queryFn: () =>
      getApiBoardsBoardidAnnouncements(board, { page: 0, size: 100 }),
  });
  const pinned =
    announcements.data?.data.content?.filter((item) => item.pinned) ?? [];
  const allLabel = board === "news" ? "모든 소식" : "모든 글";
  const searchLabel = board === "news" ? "소식 검색" : "게시글 검색";
  const postTypes =
    info.data?.data.postTypes?.filter((type) =>
      type.usages?.includes("POST"),
    ) ?? [];
  const submitSearch = () => setSearch(keyword.trim());
  const closeSearch = () => {
    setKeyword("");
    setSearch("");
    setSearchOpen(false);
    searchButton.current?.focus();
  };
  return (
    <View style={feed.screen}>
      <InfiniteList
        compact
        rowGap={10}
        hideTitle
        title={board === "news" ? "위스키 소식" : "커뮤니티"}
        {...query.feed}
        error={query.feed.error ?? (resource === "posts" ? info.error : null)}
        footer={<View style={feed.composeSpace} />}
        header={
          resource === "announcements" ? (
            <View style={feed.noticeHeader}>
              <View style={feed.noticeHeaderCopy}>
                <EditorialEyebrow>BOARD NOTICES</EditorialEyebrow>
                <Text accessibilityRole="header" style={feed.noticeHeaderTitle}>
                  {board === "news" ? "소식 공지사항" : "커뮤니티 공지사항"}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${allLabel}로 돌아가기`}
                onPress={() => setResource("posts")}
                style={({ pressed }) => [
                  feed.noticeBackPill,
                  pressed && feed.pressed,
                ]}
              >
                <ArrowLeft size={14} color={amberCellar.colors.secondary} />
                <Text style={feed.noticeBackText}>{allLabel}로 돌아가기</Text>
              </Pressable>
            </View>
          ) : (
            <View testID="board-feed-tools" style={feed.tools}>
              <View style={feed.noticeStrip}>
                <View style={feed.noticeAccentBar} pointerEvents="none" />
                {announcements.isPending ? (
                  <View style={feed.noticeLoading}>
                    <Loading variant="inline" label="공지 불러오는 중" />
                  </View>
                ) : announcements.isError ? (
                  <View style={feed.noticeError}>
                    <Label muted>공지를 불러오지 못했어요.</Label>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="공지 다시 불러오기"
                      onPress={() => void announcements.refetch()}
                      style={feed.retryButton}
                    >
                      <Text style={feed.retryText}>재시도</Text>
                    </Pressable>
                  </View>
                ) : pinned[0] ? (
                  <SurfaceLink
                    href={itemPath(pinned[0], board, true)}
                    accessibilityLabel={`공지 · ${pinned[0].title}`}
                    style={feed.noticeLink}
                  >
                    <Badge
                      label="필독"
                      tone="primary"
                      style={feed.noticeBadge}
                    />
                    <Text numberOfLines={1} style={feed.noticeText}>
                      {pinned[0].title}
                    </Text>
                  </SurfaceLink>
                ) : (
                  <View style={feed.emptyNoticeWrap}>
                    <Badge
                      label="필독"
                      tone="neutral"
                      style={feed.noticeBadge}
                    />
                    <Text
                      numberOfLines={1}
                      style={[feed.noticeText, feed.emptyNotice]}
                    >
                      상단에 고정된 공지가 없습니다.
                    </Text>
                  </View>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="공지 더 보기"
                  onPress={() => setResource("announcements")}
                  style={({ pressed }) => [
                    feed.noticeMore,
                    pressed && feed.pressed,
                  ]}
                >
                  <Text style={feed.noticeMoreText}>전체</Text>
                  <ChevronRight size={15} color={amberCellar.colors.outline} />
                </Pressable>
              </View>
              <View style={feed.toolbar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={feed.filterScroll}
                  contentContainerStyle={feed.filters}
                >
                  <SlidingPillContainer
                    activeRect={postTypeSeg.activeRect}
                    testID="board-filter-sliding-thumb"
                    style={{ gap: 8 }}
                  >
                    {[{ code: undefined, name: allLabel }, ...postTypes].map(
                      (type) => {
                        const active = postTypeCode === type.code;
                        return (
                          <Pressable
                            key={type.code ?? "all"}
                            onLayout={postTypeSeg.onSegmentLayout(
                              type.code ?? "all",
                            )}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            aria-selected={active}
                            onPress={() => setPostTypeCode(type.code)}
                            style={({ pressed }) => [
                              feed.filterPill,
                              active &&
                                (postTypeSeg.hasThumb
                                  ? {
                                      backgroundColor: "transparent",
                                      borderColor: "transparent",
                                    }
                                  : feed.filterPillActive),
                              pressed && feed.pressed,
                            ]}
                          >
                            <Text
                              style={[
                                feed.filterText,
                                active && feed.selectedText,
                              ]}
                            >
                              {type.name ?? type.code}
                            </Text>
                          </Pressable>
                        );
                      },
                    )}
                  </SlidingPillContainer>
                </ScrollView>
                <Pressable
                  ref={searchButton}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={`${searchLabel} ${searchOpen ? "닫기" : "열기"}`}
                  accessibilityState={{ expanded: searchOpen }}
                  onPress={() =>
                    searchOpen ? closeSearch() : setSearchOpen(true)
                  }
                  style={({ pressed }) => [
                    feed.searchToggle,
                    (searchOpen || Boolean(search)) && feed.searchToggleActive,
                    pressed && feed.pressed,
                  ]}
                >
                  {searchOpen ? (
                    <X size={16} color={amberCellar.colors.primary} />
                  ) : (
                    <Search
                      size={16}
                      color={
                        search
                          ? amberCellar.colors.primary
                          : amberCellar.colors.onSurfaceVariant
                      }
                    />
                  )}
                </Pressable>
              </View>
              <AnimatedDisclosure expanded={searchOpen}>
                <View style={feed.search}>
                  <View
                    style={[
                      feed.searchBox,
                      searchFocused && feed.searchBoxFocused,
                    ]}
                  >
                    <Search
                      size={16}
                      color={
                        searchFocused
                          ? amberCellar.colors.primary
                          : amberCellar.colors.outline
                      }
                    />
                    <TextInput
                      autoFocus
                      accessibilityLabel={searchLabel}
                      placeholder={
                        board === "news"
                          ? "소식 제목으로 검색..."
                          : "게시글 제목으로 검색..."
                      }
                      placeholderTextColor={amberCellar.colors.outline}
                      value={keyword}
                      onChangeText={setKeyword}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setSearchFocused(false)}
                      returnKeyType="search"
                      onSubmitEditing={submitSearch}
                      autoCapitalize="none"
                      autoCorrect={false}
                      selectionColor={amberCellar.colors.primary}
                      underlineColorAndroid="transparent"
                      style={feed.searchInput}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="검색"
                      onPress={submitSearch}
                      style={({ pressed }) => [
                        feed.searchSubmit,
                        pressed && feed.pressed,
                      ]}
                    >
                      <Text style={feed.searchSubmitText}>검색</Text>
                    </Pressable>
                  </View>
                  {search ? (
                    <Text
                      accessibilityLiveRegion="polite"
                      style={feed.searchSummary}
                    >
                      ‘{search}’ 검색 결과 · 닫으면 전체 목록으로 돌아가요.
                    </Text>
                  ) : null}
                </View>
              </AnimatedDisclosure>
              {info.isPending ? (
                <Loading variant="inline" label="게시판 분류 불러오는 중" />
              ) : null}
            </View>
          )
        }
        renderItem={(item) => (
          <FeedRow
            item={item}
            board={board}
            notice={resource === "announcements"}
          />
        )}
      />
      {resource === "posts" ? (
        <View
          pointerEvents="box-none"
          style={[feed.composeAnchor, { bottom: composeBottom }]}
        >
          <ComposeButton href={`/board/${board}/posts/new`} />
        </View>
      ) : null}
    </View>
  );
}

const feed = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  composeAnchor: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
  tools: {
    gap: 10,
    paddingTop: 6,
    paddingBottom: 4,
  },
  noticeStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    minHeight: 44,
    overflow: "hidden",
  },
  noticeAccentBar: {
    width: 4,
    alignSelf: "stretch",
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  noticeLoading: {
    flex: 1,
    paddingLeft: 12,
  },
  noticeLink: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    paddingLeft: 10,
    paddingRight: 4,
    minHeight: 44,
  },
  noticeBadge: {
    alignSelf: "center",
  },
  noticeText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    flexShrink: 1,
  },
  emptyNoticeWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 10,
  },
  emptyNotice: {
    color: amberCellar.colors.outline,
  },
  noticeMore: {
    minHeight: 44,
    paddingHorizontal: 10,
    flexDirection: "row",
    gap: 2,
    alignItems: "center",
  },
  noticeMoreText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
  },
  noticeError: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    paddingLeft: 12,
  },
  retryButton: {
    minWidth: 44,
    minHeight: 40,
    paddingHorizontal: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  retryText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12,
    color: amberCellar.colors.primary,
  },
  noticeHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    paddingTop: 10,
    paddingBottom: 6,
  },
  noticeHeaderCopy: {
    gap: 4,
  },
  noticeHeaderTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.onSurface,
  },
  noticeBackPill: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  noticeBackText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterScroll: { flex: 1, minWidth: 0 },
  filters: {
    gap: 8,
    paddingRight: 4,
    alignItems: "center",
  },
  filterPill: {
    minWidth: 48,
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443840",
    alignItems: "center",
    justifyContent: "center",
  },
  filterPillActive: {
    backgroundColor: amberCellar.colors.primaryContainer,
    borderColor: "#ffb87740",
  },
  filterText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  selectedText: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.onPrimaryContainer,
  },
  searchToggle: {
    width: 36,
    height: 36,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443840",
    alignItems: "center",
    justifyContent: "center",
  },
  searchToggleActive: {
    borderColor: "#d98a3c66",
    backgroundColor: "#d98a3c1f",
  },
  search: { paddingTop: 2, paddingBottom: 4, gap: 6 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
  },
  searchBoxFocused: {
    borderColor: amberCellar.colors.primaryContainer,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    paddingVertical: 8,
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    color: amberCellar.colors.onSurface,
  },
  searchSubmit: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  searchSubmitText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onPrimaryContainer,
  },
  searchSummary: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 5,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
  },
  topMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  byline: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: amberCellar.colors.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarOfficial: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29166",
  },
  avatarIcon: {
    width: 14,
    height: 14,
  },
  initial: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 10,
    color: amberCellar.colors.secondary,
  },
  author: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
    flexShrink: 1,
  },
  authorOfficial: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.secondary,
  },
  date: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    flexShrink: 0,
    ...tabularNums,
  },
  title: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  preview: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    rowGap: 6,
    paddingTop: 2,
  },
  counters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    flexShrink: 1,
    minWidth: 0,
  },
  counter: { flexDirection: "row", alignItems: "center", gap: 4 },
  metricText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  metricAccent: {
    color: amberCellar.colors.primary,
  },
  composeSpace: { height: 72 },
  pressed: { opacity: 0.72 },
});
