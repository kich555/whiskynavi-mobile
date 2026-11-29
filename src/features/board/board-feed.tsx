import { AnimatedDisclosure } from "@/components/native/disclosure";
import { ComposeButton } from "./compose-button";
import { memo, useMemo, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView as NativeSafeAreaView } from "react-native-screens/experimental";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  Eye,
  MessageSquare,
  Pin,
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
  Action,
  Field,
  InfiniteList,
  Label,
  Loading,
  SurfaceLink,
  colors,
} from "@/components/native/ui";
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
  return (
    <SurfaceLink
      href={itemPath(item, board, notice)}
      testID={`board-row-${item.id}`}
      style={feed.row}
    >
      <View style={feed.byline}>
        {item.authorAdmin || notice ? (
          <Image
            source={require("../../../assets/images/brand-icon.png")}
            style={feed.avatar}
            tintColor={colors.muted}
            contentFit="contain"
            accessibilityElementsHidden
          />
        ) : (
          <View style={feed.avatar} accessible={false}>
            <Text style={feed.initial}>{Array.from(author)[0]}</Text>
          </View>
        )}
        <Text style={feed.author} numberOfLines={1}>
          {author}
        </Text>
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
        <View style={feed.badge}>
          <Text style={feed.category}>
            {notice ? "공지사항" : item.postType?.name || "이야기"}
          </Text>
        </View>
        <View style={feed.counters}>
          {item.commentCount != null ? (
            <View style={feed.counter}>
              <MessageSquare size={14} color={colors.muted} />
              <Text style={feed.meta}>댓글 {item.commentCount}</Text>
            </View>
          ) : null}
          {item.viewCount != null ? (
            <View style={feed.counter}>
              <Eye size={14} color={colors.muted} />
              <Text
                accessibilityLabel={`조회 ${item.viewCount}회`}
                style={feed.meta}
              >
                {item.viewCount.toLocaleString("ko-KR")}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </SurfaceLink>
  );
});

export function BoardScreen({ board }: { board: Board }) {
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [postTypeCode, setPostTypeCode] = useState<string>();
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
        hideTitle
        title={board === "news" ? "위스키 소식" : "커뮤니티"}
        {...query.feed}
        error={query.feed.error ?? (resource === "posts" ? info.error : null)}
        footer={<View style={feed.composeSpace} />}
        header={
          resource === "announcements" ? (
            <View style={feed.noticeHeader}>
              <Text accessibilityRole="header" style={feed.title}>
                {board === "news" ? "소식 공지사항" : "커뮤니티 공지사항"}
              </Text>
              <Action
                title={`${allLabel}로 돌아가기`}
                onPress={() => setResource("posts")}
                secondary
              />
            </View>
          ) : (
            <View testID="board-feed-tools">
              <View style={feed.noticeStrip}>
                {announcements.isPending ? (
                  <Loading variant="inline" label="공지 불러오는 중" />
                ) : announcements.isError ? (
                  <View style={feed.noticeError}>
                    <Label muted>공지를 불러오지 못했어요.</Label>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="공지 다시 불러오기"
                      onPress={() => void announcements.refetch()}
                      style={feed.iconButton}
                    >
                      <Text style={feed.meta}>재시도</Text>
                    </Pressable>
                  </View>
                ) : pinned[0] ? (
                  <SurfaceLink
                    href={itemPath(pinned[0], board, true)}
                    accessibilityLabel={`공지 · ${pinned[0].title}`}
                    style={feed.noticeLink}
                  >
                    <Pin size={15} color={colors.muted} />
                    <Text numberOfLines={1} style={feed.noticeText}>
                      {pinned[0].title}
                    </Text>
                  </SurfaceLink>
                ) : (
                  <Text style={[feed.noticeText, feed.emptyNotice]}>
                    상단에 고정된 공지가 없습니다.
                  </Text>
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
                  <Text style={feed.meta}>전체</Text>
                  <ChevronRight size={16} color={colors.muted} />
                </Pressable>
              </View>
              <View style={feed.toolbar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={feed.filterScroll}
                  contentContainerStyle={feed.filters}
                >
                  {[{ code: undefined, name: allLabel }, ...postTypes].map(
                    (type) => (
                      <Pressable
                        key={type.code ?? "all"}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: postTypeCode === type.code,
                        }}
                        aria-selected={postTypeCode === type.code}
                        onPress={() => setPostTypeCode(type.code)}
                        style={({ pressed }) => [
                          feed.filter,
                          pressed && feed.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            feed.filterText,
                            postTypeCode === type.code && feed.selectedText,
                          ]}
                        >
                          {type.name ?? type.code}
                        </Text>
                        {postTypeCode === type.code ? (
                          <View style={feed.selectedLine} />
                        ) : null}
                      </Pressable>
                    ),
                  )}
                </ScrollView>
                <Pressable
                  ref={searchButton}
                  accessibilityRole="button"
                  accessibilityLabel={`${searchLabel} ${searchOpen ? "닫기" : "열기"}`}
                  accessibilityState={{ expanded: searchOpen }}
                  onPress={() =>
                    searchOpen ? closeSearch() : setSearchOpen(true)
                  }
                  style={({ pressed }) => [
                    feed.iconButton,
                    pressed && feed.pressed,
                  ]}
                >
                  {searchOpen ? (
                    <X size={20} color={colors.text} />
                  ) : (
                    <Search
                      size={20}
                      color={search ? colors.text : colors.muted}
                    />
                  )}
                </Pressable>
              </View>
              <AnimatedDisclosure expanded={searchOpen}>
                <View style={feed.search}>
                  <Field
                    autoFocus
                    label={searchLabel}
                    placeholder="제목으로 검색"
                    value={keyword}
                    onChangeText={setKeyword}
                    returnKeyType="search"
                    onSubmitEditing={submitSearch}
                    trailing={
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="검색"
                        onPress={submitSearch}
                        style={feed.iconButton}
                      >
                        <Search size={20} color={colors.text} />
                      </Pressable>
                    }
                  />
                  {search ? (
                    <Text accessibilityLiveRegion="polite" style={feed.meta}>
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
        <NativeSafeAreaView
          pointerEvents="box-none"
          edges={{ bottom: true, top: false, left: false, right: false }}
          style={StyleSheet.absoluteFill}
        >
          <View pointerEvents="box-none" style={feed.screenOverlay}>
            <ComposeButton href={`/board/${board}/posts/new`} />
          </View>
        </NativeSafeAreaView>
      ) : null}
    </View>
  );
}

const feed = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenOverlay: { flex: 1 },
  noticeStrip: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 8,
    minHeight: 44,
  },
  noticeLink: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    paddingLeft: 12,
    minHeight: 44,
  },
  noticeText: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
    flexShrink: 1,
  },
  emptyNotice: { color: colors.muted, flex: 1, paddingLeft: 12 },
  noticeMore: {
    minHeight: 44,
    paddingHorizontal: 10,
    flexDirection: "row",
    gap: 2,
    alignItems: "center",
  },
  noticeError: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    paddingLeft: 12,
  },
  noticeHeader: { gap: 12, paddingVertical: 12 },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    marginTop: 4,
  },
  filterScroll: { flex: 1, minWidth: 0 },
  filters: { gap: 20, paddingRight: 12 },
  filter: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  filterText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  selectedText: { fontFamily: "NaviSansBold", color: colors.text },
  selectedLine: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.text,
  },
  iconButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  search: { paddingVertical: 12, gap: 8 },
  row: {
    paddingVertical: 16,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  byline: { flexDirection: "row", alignItems: "center", gap: 8 },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontFamily: "NaviSansBold", fontSize: 13, color: colors.muted },
  author: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 20,
    color: colors.text,
    flexShrink: 1,
  },
  date: {
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
    flexShrink: 0,
  },
  title: {
    fontFamily: "NaviSansBold",
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
  },
  preview: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 21,
    color: "#b6bdc7",
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badge: {
    maxWidth: "100%",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 6,
  },
  category: {
    fontFamily: "NaviSans",
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
  },
  counters: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  counter: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: {
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  composeSpace: { height: 60 },
  pressed: { opacity: 0.65 },
});
