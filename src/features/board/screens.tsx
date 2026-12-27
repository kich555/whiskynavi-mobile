import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CornerDownRight,
  Ellipsis,
  MessageSquare,
  Pencil,
  X,
} from "lucide-react-native";
import {
  getApiBoardsAnnouncementsAnnouncementid,
  getApiBoardsBoardid,
  postApiBoardsBoardidPostsPostidViews,
  postApiAdminBoardsBoardidPostsPostidDelete,
  putApiAdminBoardsBoardidPostsPostidPostType,
  getApiBoardsBoardidAnnouncementsAnnouncementid,
  getApiBoardsBoardidPostsPostid,
  getApiBoardsBoardidPostsPostidComments,
  postApiBoardsBoardidPosts,
  putApiBoardsBoardidPostsPostid,
  deleteApiBoardsBoardidPostsPostid,
  postApiBoardsBoardidPostsPostidComments,
  putApiBoardsBoardidPostsPostidCommentsCommentid,
  deleteApiBoardsBoardidPostsPostidCommentsCommentid,
  getApiUsersMe,
  type PostResponse,
  type CommentResponse,
} from "@/apis/generated/api";
import {
  Action,
  Badge,
  Field,
  FilterChip,
  Loading,
  Message,
  NavLink,
  InfiniteList,
  RequireAuth,
  Screen,
  Sheet,
  SheetOptionRow,
  SheetSectionLabel,
  confirmAction,
  useTask,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { RichContent } from "@/components/native/rich-content";
import { Editor } from "@/components/native/editor";
import {
  KeyboardContainer,
  useKeyboardState,
} from "@/components/native/keyboard";
import {
  getStickyComposerEdges,
  shouldShowStickyComposer,
} from "@/lib/keyboard";
import { useSession } from "@/lib/providers";
import { findCachedPost } from "@/lib/detail-cache";
import { useAfterTransition } from "@/lib/use-after-transition";
import { plainText } from "@/lib/content";
import { isLargeFontScale } from "@/lib/responsive";

type ComposerMode =
  | { kind: "comment" }
  | {
      kind: "reply";
      commentId: number;
      authorName: string;
      rootIndex: number;
    }
  | {
      kind: "edit";
      commentId: number;
      authorName: string;
      rootIndex: number;
    };

export { BoardScreen } from "./board-feed";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatPostDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(0, 10).replaceAll("-", ".");
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatCommentDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(5, 10).replaceAll("-", ".");
  return `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function Comment({
  comment,
  board,
  postId,
  postAuthorId,
  userId,
  depth = 0,
  rootIndex = 0,
  activeMode,
  onReply,
  onEdit,
  onDeleted,
  refresh,
}: {
  comment: CommentResponse;
  board: string;
  postId: number;
  postAuthorId?: number;
  userId?: number;
  depth?: number;
  rootIndex?: number;
  activeMode: ComposerMode;
  onReply: (target: {
    commentId: number;
    authorName: string;
    rootIndex: number;
  }) => void;
  onEdit: (target: {
    commentId: number;
    authorName: string;
    content: string;
    rootIndex: number;
  }) => void;
  onDeleted: (commentId: number) => void;
  refresh: () => void;
}) {
  const task = useTask();
  const isPostAuthor =
    postAuthorId != null && comment.authorId === postAuthorId;
  const authorName = comment.authorNickname || "작성자";
  const isReply = depth > 0;
  const isReplyingHere =
    activeMode.kind === "reply" && activeMode.commentId === comment.id;
  const isEditingHere =
    activeMode.kind === "edit" && activeMode.commentId === comment.id;
  const isHighlighted = isReplyingHere || isEditingHere;
  const hasFooterActions = Boolean(userId || userId === comment.authorId);
  return (
    <View style={boardStyles.commentThreadGroup}>
      <View
        style={[
          isReply ? boardStyles.replyCard : boardStyles.commentCard,
          isHighlighted && boardStyles.commentCardActive,
        ]}
      >
        <View style={boardStyles.commentHeader}>
          <View style={boardStyles.commentAuthorRow}>
            {comment.authorAdmin ? (
              <View
                style={[
                  boardStyles.commentAvatar,
                  isReply && boardStyles.replyAvatar,
                  boardStyles.commentAvatarOfficial,
                ]}
                accessible={false}
              >
                <Image
                  source={require("../../../assets/images/brand-icon.png")}
                  style={boardStyles.avatarEmblem}
                  tintColor={amberCellar.colors.secondary}
                  contentFit="contain"
                  accessibilityElementsHidden
                />
              </View>
            ) : (
              <View
                style={[
                  boardStyles.commentAvatar,
                  isReply && boardStyles.replyAvatar,
                ]}
                accessible={false}
              >
                <Text style={boardStyles.commentAvatarInitial}>
                  {Array.from(authorName)[0]}
                </Text>
              </View>
            )}
            <Text style={boardStyles.commentAuthor} numberOfLines={1}>
              {authorName}
            </Text>
            {comment.authorAdmin ? (
              <Badge label="관리자" tone="primary" />
            ) : null}
            {isPostAuthor ? <Badge label="작성자" tone="neutral" /> : null}
          </View>
          <Text style={boardStyles.commentDate}>
            {formatCommentDate(comment.createdAt)}
          </Text>
        </View>
        <Text selectable style={boardStyles.commentBody}>
          {comment.content}
        </Text>
        {hasFooterActions ? (
          <View style={boardStyles.commentFooter}>
            {userId && comment.id != null ? (
              <Pressable
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={isReplyingHere ? "답글 취소" : "답글 쓰기"}
                accessibilityState={{ selected: isReplyingHere }}
                onPress={() =>
                  onReply({
                    commentId: comment.id!,
                    authorName,
                    rootIndex,
                  })
                }
                style={({ pressed }) => [
                  boardStyles.inlineAction,
                  pressed && boardStyles.pressed,
                ]}
              >
                <CornerDownRight
                  size={13}
                  color={
                    isReplyingHere
                      ? amberCellar.colors.primary
                      : amberCellar.colors.outline
                  }
                />
                <Text
                  style={[
                    boardStyles.inlineActionText,
                    isReplyingHere && boardStyles.inlineActionTextActive,
                  ]}
                >
                  {isReplyingHere ? "답글 작성 중" : "답글 쓰기"}
                </Text>
              </Pressable>
            ) : (
              <View />
            )}
            {userId === comment.authorId && comment.id != null ? (
              <View style={boardStyles.ownerActions}>
                <Pressable
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={isEditingHere ? "수정 취소" : "댓글 수정"}
                  accessibilityState={{ selected: isEditingHere }}
                  onPress={() =>
                    onEdit({
                      commentId: comment.id!,
                      authorName,
                      content: comment.content ?? "",
                      rootIndex,
                    })
                  }
                  style={({ pressed }) => [
                    boardStyles.inlineAction,
                    pressed && boardStyles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      boardStyles.inlineActionText,
                      isEditingHere && boardStyles.inlineActionTextActive,
                    ]}
                  >
                    {isEditingHere ? "수정 중" : "댓글 수정"}
                  </Text>
                </Pressable>
                <Text style={boardStyles.actionDot}>·</Text>
                <Pressable
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="댓글 삭제"
                  accessibilityState={{ disabled: task.pending }}
                  disabled={task.pending}
                  onPress={() =>
                    confirmAction(
                      "댓글 삭제",
                      "댓글을 삭제하시겠습니까?",
                      () =>
                        void task.run(async () => {
                          await deleteApiBoardsBoardidPostsPostidCommentsCommentid(
                            board,
                            postId,
                            comment.id!,
                          );
                          onDeleted(comment.id!);
                          refresh();
                        }),
                    )
                  }
                  style={({ pressed }) => [
                    boardStyles.inlineAction,
                    task.pending && boardStyles.disabled,
                    pressed && boardStyles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      boardStyles.inlineActionText,
                      boardStyles.deleteActionText,
                    ]}
                  >
                    댓글 삭제
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}
        <Message error={task.error} />
      </View>
      {comment.replies && comment.replies.length > 0 ? (
        <View
          style={
            depth === 0
              ? boardStyles.repliesThread
              : boardStyles.repliesThreadNested
          }
        >
          {comment.replies.map((item) => (
            <Comment
              key={item.id}
              comment={item}
              board={board}
              postId={postId}
              postAuthorId={postAuthorId}
              userId={userId}
              depth={depth + 1}
              rootIndex={rootIndex}
              activeMode={activeMode}
              onReply={onReply}
              onEdit={onEdit}
              onDeleted={onDeleted}
              refresh={refresh}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function PostScreen({
  board,
  announcement = false,
}: {
  board: string;
  announcement?: boolean;
}) {
  const params = useLocalSearchParams<{
    postId?: string;
    announcementId?: string;
  }>();
  const id = Number(params.postId ?? params.announcementId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const { signedIn } = useSession();
  const [comment, setComment] = useState("");
  const [composerFocused, setComposerFocused] = useState(false);
  const [composerMode, setComposerMode] = useState<ComposerMode>({
    kind: "comment",
  });
  const listRef = useRef<FlatList<CommentResponse>>(null);
  const composerInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const keyboard = useKeyboardState();
  const task = useTask();
  const client = useQueryClient();
  const settled = useAfterTransition();
  const scrollToCommentIndex = useCallback((index: number) => {
    if (Platform.OS === "web" || index < 0) return;
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index,
        viewPosition: 0.35,
        animated: true,
      });
    }, 120);
  }, []);
  const resetComposerMode = useCallback(() => {
    setComposerMode({ kind: "comment" });
    setComment("");
  }, []);
  const handleStartReply = useCallback(
    (target: { commentId: number; authorName: string; rootIndex: number }) => {
      if (
        composerMode.kind === "reply" &&
        composerMode.commentId === target.commentId
      ) {
        resetComposerMode();
        return;
      }
      if (composerMode.kind === "edit") {
        setComment("");
      }
      setComposerMode({ kind: "reply", ...target });
      composerInputRef.current?.focus();
      scrollToCommentIndex(target.rootIndex);
    },
    [composerMode, resetComposerMode, scrollToCommentIndex],
  );
  const handleStartEdit = useCallback(
    (target: {
      commentId: number;
      authorName: string;
      content: string;
      rootIndex: number;
    }) => {
      if (
        composerMode.kind === "edit" &&
        composerMode.commentId === target.commentId
      ) {
        resetComposerMode();
        return;
      }
      setComposerMode({
        kind: "edit",
        commentId: target.commentId,
        authorName: target.authorName,
        rootIndex: target.rootIndex,
      });
      setComment(target.content);
      composerInputRef.current?.focus();
      scrollToCommentIndex(target.rootIndex);
    },
    [composerMode, resetComposerMode, scrollToCommentIndex],
  );
  const handleCommentDeleted = useCallback((deletedId: number) => {
    setComposerMode((prev) => {
      if (prev.kind !== "comment" && prev.commentId === deletedId) {
        setComment("");
        return { kind: "comment" };
      }
      return prev;
    });
  }, []);
  useEffect(() => () => clearTimeout(scrollTimer.current), []);
  const activeRootIndex =
    composerMode.kind === "comment" ? null : composerMode.rootIndex;
  useEffect(() => {
    if (Platform.OS === "web" || activeRootIndex == null) return;
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      scrollToCommentIndex(activeRootIndex);
    });
    return () => sub.remove();
  }, [activeRootIndex, scrollToCommentIndex]);
  const handleScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({
        offset: Math.max(0, info.averageItemLength * info.index),
        animated: true,
      });
      setTimeout(() => {
        listRef.current?.scrollToIndex({
          index: info.index,
          viewPosition: 0.35,
          animated: true,
        });
      }, 160);
    },
    [],
  );
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => getApiUsersMe(),
    enabled: signedIn,
  });
  const query = useQuery({
    queryKey: [announcement ? "announcement" : "post", board, id],
    queryFn: async () =>
      announcement
        ? board === "global"
          ? (await getApiBoardsAnnouncementsAnnouncementid(id)).data
          : (await getApiBoardsBoardidAnnouncementsAnnouncementid(board, id))
              .data
        : (await getApiBoardsBoardidPostsPostid(board, id)).data,
    placeholderData: () => findCachedPost(client, board, id, announcement),
    enabled: valid,
  });
  const comments = useQuery({
    queryKey: ["comments", board, id],
    queryFn: () => getApiBoardsBoardidPostsPostidComments(board, id),
    enabled: valid && !announcement && settled,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["comments", board, id] });
  };
  const viewed = useRef("");
  useEffect(() => {
    const key = `${board}/${id}`;
    if (announcement || !valid || !settled || viewed.current === key) return;
    viewed.current = key;
    void postApiBoardsBoardidPostsPostidViews(board, id).catch(() => {});
  }, [board, id, announcement, valid, settled]);
  const post = query.data;
  const postAuthorId = post && "authorId" in post ? post.authorId : undefined;
  const postAuthorName =
    post && "authorNickname" in post && post.authorNickname
      ? post.authorNickname
      : "위스키내비";
  const postAuthorAdmin =
    Boolean(announcement) ||
    Boolean(post && "authorAdmin" in post && post.authorAdmin);
  const postViewCount =
    post && "viewCount" in post ? post.viewCount : undefined;
  const postCategoryLabel = announcement
    ? "공지사항"
    : post && "postType" in post && post.postType?.name
      ? post.postType.name
      : board === "news"
        ? "위스키 소식"
        : "커뮤니티";
  const commentCount = comments.data?.data.length ?? 0;
  const canSubmitComment = !task.pending && Boolean(comment.trim());
  const showStickyComposer = shouldShowStickyComposer({
    announcement,
    hasPost: Boolean(post),
    inlineFocused: false,
  });
  const composerInputLabel =
    composerMode.kind === "reply"
      ? "답글"
      : composerMode.kind === "edit"
        ? "댓글 수정"
        : "댓글 내용";
  const composerPlaceholder =
    composerMode.kind === "reply"
      ? `${composerMode.authorName}님에게 답글을 입력해 주세요...`
      : composerMode.kind === "edit"
        ? "수정할 내용을 입력해 주세요..."
        : "댓글을 입력해 주세요...";
  const composerSubmitLabel =
    composerMode.kind === "reply"
      ? "답글 등록"
      : composerMode.kind === "edit"
        ? "수정 저장"
        : "댓글 등록";
  const composerSubmitText = composerMode.kind === "edit" ? "저장" : "등록";
  const handleSubmitComposer = () =>
    void task.run(async () => {
      if (composerMode.kind === "edit") {
        await putApiBoardsBoardidPostsPostidCommentsCommentid(
          board,
          id,
          composerMode.commentId,
          { content: comment },
        );
      } else if (composerMode.kind === "reply") {
        await postApiBoardsBoardidPostsPostidComments(board, id, {
          content: comment,
          parentCommentId: composerMode.commentId,
        });
      } else {
        await postApiBoardsBoardidPostsPostidComments(board, id, {
          content: comment,
        });
      }
      resetComposerMode();
      if (Platform.OS !== "web") Keyboard.dismiss();
      refresh();
    });
  return (
    <KeyboardContainer style={boardStyles.postScreen}>
      <View style={boardStyles.postListWrap}>
        <InfiniteList
          listRef={listRef}
          omitBottomSafeArea={showStickyComposer}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          compact
          rowGap={10}
          title={announcement ? "공지사항" : "게시글"}
          intro={<View />}
          items={!announcement ? (comments.data?.data ?? []) : []}
          hasNext={false}
          loadMore={() => {}}
          loading={Boolean(post) && !announcement && comments.isLoading}
          error={!valid ? "게시글 번호가 올바르지 않습니다." : query.error}
          refresh={() => {
            void query.refetch();
            refresh();
          }}
          refreshing={query.isRefetching}
          endText=""
          emptyText={post && !announcement ? "첫 댓글을 남겨보세요." : ""}
          header={
            <View style={boardStyles.detailHeader}>
              {!post && query.isPending ? <Loading variant="article" /> : null}
              {post ? (
                <View testID="post-original" style={boardStyles.original}>
                  <View style={boardStyles.originalTopRow}>
                    <Badge
                      label={postCategoryLabel}
                      tone={announcement ? "primary" : "secondary"}
                      style={boardStyles.centeredBadge}
                    />
                    <View style={boardStyles.originalTopRight}>
                      <Text style={boardStyles.postDate}>
                        {formatPostDate(post.createdAt)}
                      </Text>
                      {!announcement &&
                      me.data?.data.roles?.some((role) =>
                        ["ROLE_ADMIN", "ROLE_SUPER_ADMIN"].includes(role),
                      ) ? (
                        <View style={{ flexShrink: 0 }}>
                          <AdminActions
                            board={board}
                            post={post as PostResponse}
                          />
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <Text
                    accessibilityRole="header"
                    style={boardStyles.postTitle}
                  >
                    {post.title}
                  </Text>
                  <View style={boardStyles.postMetaBar}>
                    <View style={boardStyles.postAuthorRow}>
                      {postAuthorAdmin ? (
                        <View
                          style={[
                            boardStyles.postAvatar,
                            boardStyles.commentAvatarOfficial,
                          ]}
                          accessible={false}
                        >
                          <Image
                            source={require("../../../assets/images/brand-icon.png")}
                            style={boardStyles.postAvatarEmblem}
                            tintColor={amberCellar.colors.secondary}
                            contentFit="contain"
                            accessibilityElementsHidden
                          />
                        </View>
                      ) : (
                        <View style={boardStyles.postAvatar} accessible={false}>
                          <Text style={boardStyles.postAvatarInitial}>
                            {Array.from(postAuthorName)[0]}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={boardStyles.postAuthorName}
                        numberOfLines={1}
                      >
                        {postAuthorName}
                      </Text>
                      {postAuthorAdmin ? (
                        <Badge label="관리자" tone="primary" />
                      ) : null}
                    </View>
                    {!announcement ? (
                      <Text style={boardStyles.postStats}>
                        {postViewCount != null
                          ? `조회 ${postViewCount.toLocaleString("ko-KR")} · `
                          : ""}
                        댓글 {commentCount}
                      </Text>
                    ) : null}
                  </View>
                  <View style={boardStyles.postBody}>
                    {query.isPlaceholderData && !post.content ? (
                      <Loading variant="inline" label="본문 불러오는 중" />
                    ) : (
                      <RichContent html={post.content} />
                    )}
                  </View>
                  {!announcement &&
                  me.data?.data.id &&
                  postAuthorId != null &&
                  me.data.data.id === postAuthorId ? (
                    <View style={boardStyles.postOwnerBar}>
                      <NavLink href={`/board/${board}/posts/${id}/edit`}>
                        게시글 수정
                      </NavLink>
                      <Action
                        secondary
                        size="compact"
                        title="게시글 삭제"
                        disabled={task.pending}
                        onPress={() =>
                          confirmAction(
                            "게시글 삭제",
                            "게시글을 삭제하시겠습니까?",
                            () =>
                              void task.run(async () => {
                                await deleteApiBoardsBoardidPostsPostid(
                                  board,
                                  id,
                                );
                                await client.invalidateQueries({
                                  queryKey: ["board-list", board],
                                });
                                router.replace(`/board/${board}` as never);
                              }),
                          )
                        }
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
              {!announcement && post ? (
                <View
                  testID="comments-section"
                  style={boardStyles.commentsHeader}
                >
                  <MessageSquare
                    size={16}
                    color={amberCellar.colors.primaryContainer}
                  />
                  <Text
                    accessibilityRole="header"
                    style={boardStyles.commentsHeading}
                  >
                    댓글{" "}
                    <Text style={boardStyles.commentsCount}>
                      {commentCount}
                    </Text>
                  </Text>
                </View>
              ) : null}
              <Message error={comments.error} />
            </View>
          }
          renderItem={(item, index) => (
            <Comment
              comment={item}
              board={board}
              postId={id}
              postAuthorId={postAuthorId}
              userId={me.data?.data.id}
              rootIndex={index}
              activeMode={composerMode}
              onReply={handleStartReply}
              onEdit={handleStartEdit}
              onDeleted={handleCommentDeleted}
              refresh={refresh}
            />
          )}
          footer={<View style={boardStyles.listBottomSpace} />}
        />
      </View>
      {showStickyComposer ? (
        <SafeAreaView
          edges={getStickyComposerEdges(keyboard.visible)}
          style={boardStyles.stickyComposerShell}
        >
          <View style={boardStyles.stickyComposerInner}>
            <Message error={task.error} />
            {signedIn ? (
              <>
                {composerMode.kind !== "comment" ? (
                  <View style={boardStyles.composerContextBar}>
                    <View style={boardStyles.composerContextLeft}>
                      {composerMode.kind === "reply" ? (
                        <CornerDownRight
                          size={13}
                          color={amberCellar.colors.primary}
                        />
                      ) : (
                        <Pencil
                          size={12}
                          color={amberCellar.colors.secondary}
                        />
                      )}
                      <Text
                        numberOfLines={1}
                        style={boardStyles.composerContextText}
                      >
                        {composerMode.kind === "reply"
                          ? `${composerMode.authorName}님에게 답글 작성 중`
                          : "댓글 수정 중"}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={
                        composerMode.kind === "reply"
                          ? "답글 취소"
                          : "수정 취소"
                      }
                      onPress={resetComposerMode}
                      style={({ pressed }) => [
                        boardStyles.composerContextClose,
                        pressed && boardStyles.pressed,
                      ]}
                    >
                      <X size={15} color={amberCellar.colors.outline} />
                    </Pressable>
                  </View>
                ) : null}
                <View style={boardStyles.stickyComposerRow}>
                  <TextInput
                    ref={composerInputRef}
                    accessibilityLabel={composerInputLabel}
                    placeholder={composerPlaceholder}
                    placeholderTextColor={amberCellar.colors.outline}
                    multiline
                    value={comment}
                    onChangeText={setComment}
                    onFocus={() => setComposerFocused(true)}
                    onBlur={() => setComposerFocused(false)}
                    selectionColor={amberCellar.colors.primary}
                    underlineColorAndroid="transparent"
                    style={[
                      boardStyles.stickyComposerInput,
                      composerFocused && boardStyles.stickyComposerInputFocused,
                      Platform.OS === "web" ? { outlineWidth: 0 } : null,
                    ]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={composerSubmitLabel}
                    accessibilityState={{ disabled: !canSubmitComment }}
                    disabled={!canSubmitComment}
                    onPress={handleSubmitComposer}
                    style={({ pressed }) => [
                      boardStyles.stickyComposerSubmit,
                      !canSubmitComment && boardStyles.disabled,
                      pressed && boardStyles.pressed,
                    ]}
                  >
                    <Text style={boardStyles.stickyComposerSubmitText}>
                      {composerSubmitText}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={boardStyles.guestBar}>
                <Text style={boardStyles.guestPromptText}>
                  로그인하면 댓글과 답글을 남길 수 있어요.
                </Text>
                <NavLink href="/sign-in">로그인하고 댓글 쓰기</NavLink>
              </View>
            )}
          </View>
        </SafeAreaView>
      ) : null}
    </KeyboardContainer>
  );
}

function PostForm({ board, post }: { board: string; post?: PostResponse }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [type, setType] = useState(post?.postType?.code);
  const [titleFocused, setTitleFocused] = useState(false);
  const { fontScale } = useWindowDimensions();
  const stackActions = isLargeFontScale(fontScale);
  const task = useTask();
  const client = useQueryClient();
  const info = useQuery({
    queryKey: ["board", board],
    queryFn: () => getApiBoardsBoardid(board),
  });
  const me = useQuery({ queryKey: ["me"], queryFn: () => getApiUsersMe() });
  const restricted = me.data?.data.isPostCreationRestricted;
  const owner = !post || me.data?.data.id === post.authorId;
  const postTypes =
    info.data?.data.postTypes?.filter((item) =>
      item.usages?.includes("POST"),
    ) ?? [];
  const submitDisabled =
    task.pending ||
    me.isPending ||
    !owner ||
    Boolean(restricted) ||
    !title.trim() ||
    (!plainText(content) && !/<img\b/i.test(content));
  if (info.isLoading || me.isLoading)
    return (
      <Screen title={post ? "게시글 수정" : "글쓰기"}>
        <Loading variant="form" />
      </Screen>
    );
  return (
    <Screen title={post ? "게시글 수정" : "글쓰기"}>
      <Message error={me.error ?? info.error ?? task.error} />
      {restricted ? (
        <View style={boardStyles.warningBanner}>
          <Text style={boardStyles.warningText}>
            현재 글 작성이 제한되었습니다.{" "}
            {me.data?.data.postCreationRestrictionReason}
          </Text>
        </View>
      ) : null}
      {!owner && me.data ? (
        <View style={boardStyles.warningBanner}>
          <Text style={boardStyles.warningText}>
            본인의 게시글만 수정할 수 있습니다.
          </Text>
        </View>
      ) : null}
      {postTypes.length > 0 ? (
        <View style={boardStyles.categoryBlock}>
          <Text style={boardStyles.sectionLabel}>말머리 선택</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={boardStyles.categoryRow}
          >
            {postTypes.map((item) => (
              <FilterChip
                key={item.code}
                compact
                selected={item.code === type}
                label={item.name ?? item.code ?? "분류"}
                onPress={() => setType(item.code)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
      <View style={boardStyles.titleSection}>
        <View style={boardStyles.titleLabelRow}>
          <Text style={boardStyles.sectionLabel}>제목</Text>
          <Text style={boardStyles.titleCounter}>{title.length} / 200</Text>
        </View>
        <TextInput
          testID="field-title"
          accessibilityLabel="제목"
          placeholder="제목을 입력해 주세요"
          placeholderTextColor={amberCellar.colors.outline}
          value={title}
          maxLength={200}
          onChangeText={setTitle}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => setTitleFocused(false)}
          selectionColor={amberCellar.colors.primary}
          underlineColorAndroid="transparent"
          style={[
            boardStyles.titleInput,
            titleFocused && boardStyles.titleInputFocused,
            Platform.OS === "web" ? { outlineWidth: 0 } : null,
          ]}
        />
      </View>
      <Editor initial={post?.content} onChange={setContent} />
      <View style={boardStyles.guidelineStrip}>
        <Text style={boardStyles.guidelineText}>
          · 주류 개인 간 불법 거래 게시물은 사전 통보 없이 삭제될 수 있습니다.
        </Text>
      </View>
      <View
        style={[
          boardStyles.composerActions,
          stackActions && boardStyles.composerActionsStacked,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="취소"
          onPress={() => router.back()}
          style={({ pressed }) => [
            boardStyles.cancelAction,
            !stackActions && boardStyles.cancelActionInline,
            pressed && boardStyles.pressed,
          ]}
        >
          <Text style={boardStyles.cancelActionText}>취소</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="저장"
          accessibilityState={{ disabled: submitDisabled }}
          disabled={submitDisabled}
          onPress={() =>
            void task.run(async () => {
              const body = {
                title: title.trim(),
                content,
                postTypeCode: type,
                hasImage: /<img\b/i.test(content),
              };
              const { data } = post
                ? await putApiBoardsBoardidPostsPostid(board, post.id!, body)
                : await postApiBoardsBoardidPosts(board, body);
              await client.invalidateQueries({
                queryKey: ["board-list", board],
              });
              await client.invalidateQueries({
                queryKey: ["post", board, data.id],
              });
              router.replace(`/board/${board}/posts/${data.id}` as never);
            })
          }
          style={({ pressed }) => [
            boardStyles.submitAction,
            !stackActions && boardStyles.submitActionInline,
            submitDisabled && boardStyles.disabled,
            pressed && boardStyles.pressed,
          ]}
        >
          <Text style={boardStyles.submitActionText}>저장</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

export function PostEditorScreen({
  board,
  edit = false,
}: {
  board: string;
  edit?: boolean;
}) {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const { signedIn } = useSession();
  const id = Number(postId);
  const query = useQuery({
    queryKey: ["post", board, id],
    queryFn: () =>
      getApiBoardsBoardidPostsPostid(board, id).then((r) => r.data),
    enabled: edit && signedIn && Number.isSafeInteger(id) && id > 0,
  });
  return (
    <RequireAuth>
      {edit ? (
        query.data ? (
          <PostForm key={query.data.id} board={board} post={query.data} />
        ) : (
          <Screen title="게시글 수정">
            <Message error={query.error} />
            {query.isLoading ? <Loading variant="form" /> : null}
          </Screen>
        )
      ) : (
        <PostForm board={board} />
      )}
    </RequireAuth>
  );
}

function AdminActions({ board, post }: { board: string; post: PostResponse }) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reason, setReason] = useState("");
  const task = useTask();
  const client = useQueryClient();
  const info = useQuery({
    queryKey: ["board", board],
    queryFn: () => getApiBoardsBoardid(board),
  });
  const boardId = post.boardId ?? info.data?.data.id;
  return (
    <>
      <Pressable
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel="게시글 관리"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => ({
          width: 36,
          height: 36,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: amberCellar.radii.pill,
          backgroundColor: amberCellar.colors.surfaceContainer,
          borderWidth: 1,
          borderColor: focused
            ? amberCellar.colors.primary
            : amberCellar.colors.hairline,
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Ellipsis size={18} color={amberCellar.colors.onSurfaceVariant} />
      </Pressable>
      <Sheet
        visible={open}
        eyebrow="POST MANAGEMENT"
        title="게시글 관리"
        onDismiss={() => setOpen(false)}
      >
        <View style={{ gap: 6 }}>
          <SheetSectionLabel>분류 변경</SheetSectionLabel>
          <View>
            {info.data?.data.postTypes
              ?.filter((type) => type.usages?.includes("POST"))
              .map((type, idx, arr) => (
                <SheetOptionRow
                  key={type.id}
                  title={type.name ?? "분류"}
                  selected={type.id === post.postType?.id}
                  disabled={task.pending || !boardId || !type.id}
                  showDivider={idx < arr.length - 1}
                  onPress={() =>
                    void task.run(async () => {
                      await putApiAdminBoardsBoardidPostsPostidPostType(
                        boardId!,
                        post.id!,
                        { postTypeId: type.id! },
                      );
                      await client.invalidateQueries({
                        queryKey: ["post", board, post.id],
                      });
                      setOpen(false);
                    })
                  }
                />
              ))}
          </View>
        </View>
        <View
          style={{
            marginTop: 8,
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: "#53443838",
            gap: 12,
          }}
        >
          <SheetSectionLabel>관리자 삭제</SheetSectionLabel>
          <Field
            label="관리자 삭제 사유"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={500}
          />
          <Action
            secondary
            title="관리자 권한으로 삭제"
            disabled={task.pending || !reason.trim() || !boardId}
            onPress={() =>
              confirmAction(
                "게시글 삭제",
                "사유를 기록하고 게시글을 삭제하시겠습니까?",
                () =>
                  void task.run(async () => {
                    await postApiAdminBoardsBoardidPostsPostidDelete(
                      boardId!,
                      post.id!,
                      { deleteReason: reason.trim() },
                    );
                    await client.invalidateQueries({
                      queryKey: ["board-list", board],
                    });
                    setOpen(false);
                    router.replace(`/board/${board}` as never);
                  }),
              )
            }
          />
        </View>
        <Message error={task.error ?? info.error} />
      </Sheet>
    </>
  );
}

const boardStyles = StyleSheet.create({
  postScreen: {
    flex: 1,
    backgroundColor: amberCellar.colors.surface,
  },
  postListWrap: {
    flex: 1,
  },
  detailHeader: {
    gap: 12,
    paddingBottom: 6,
  },
  original: {
    padding: 18,
    gap: 14,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  originalTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    rowGap: 6,
  },
  centeredBadge: {
    alignSelf: "center",
  },
  originalTopRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  postTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.onSurface,
  },
  postMetaBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.surfaceHigh,
  },
  postAuthorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  postAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#53443866",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  postAvatarEmblem: {
    width: 16,
    height: 16,
  },
  postAvatarInitial: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12,
    color: amberCellar.colors.onSurface,
  },
  postAuthorName: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
    flexShrink: 1,
  },
  postDate: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  postStats: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  postBody: {
    paddingVertical: 2,
  },
  postOwnerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#53443840",
  },
  commentsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 10,
    paddingTop: 10,
    paddingBottom: 4,
    paddingHorizontal: 2,
  },
  commentsHeading: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  commentsCount: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.primaryContainer,
    ...tabularNums,
  },
  commentThreadGroup: {
    gap: 8,
  },
  commentCard: {
    padding: 15,
    gap: 9,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
  },
  replyCard: {
    padding: 14,
    gap: 8,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443833",
  },
  commentCardActive: {
    borderColor: amberCellar.colors.primaryContainer,
    backgroundColor: "#261f19",
  },
  repliesThread: {
    marginLeft: 12,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: amberCellar.colors.outlineVariant,
    gap: 8,
  },
  repliesThreadNested: {
    gap: 8,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  commentAuthorRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  commentAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  replyAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  commentAvatarOfficial: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderColor: "#e0c29155",
  },
  avatarEmblem: {
    width: 15,
    height: 15,
  },
  commentAvatarInitial: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 11,
    color: amberCellar.colors.onSurface,
  },
  commentAuthor: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
    flexShrink: 1,
  },
  commentDate: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    flexShrink: 0,
    ...tabularNums,
  },
  commentBody: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  commentFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 2,
  },
  inlineAction: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  inlineActionText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
  },
  inlineActionTextActive: {
    color: amberCellar.colors.primary,
  },
  deleteActionText: {
    color: amberCellar.colors.error,
  },
  actionDot: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    color: amberCellar.colors.outlineVariant,
  },
  ownerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  composerContextBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 2,
  },
  composerContextLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  composerContextText: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
  },
  composerContextClose: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  listBottomSpace: {
    height: 16,
  },
  stickyComposerShell: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.surfaceHigh,
  },
  stickyComposerInner: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  stickyComposerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  stickyComposerInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    maxHeight: 110,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surface,
    borderWidth: 1,
    borderColor: "#53443899",
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  stickyComposerInputFocused: {
    borderColor: amberCellar.colors.primaryContainer,
  },
  stickyComposerSubmit: {
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stickyComposerSubmitText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 18,
    color: amberCellar.colors.onPrimaryContainer,
  },
  guestBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  guestPromptText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  categoryBlock: {
    gap: 10,
  },
  categoryRow: {
    gap: 8,
    paddingBottom: 2,
  },
  titleSection: {
    gap: 8,
  },
  titleLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionLabel: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  titleCounter: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  titleInput: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 15,
    color: amberCellar.colors.onSurface,
  },
  titleInputFocused: {
    borderColor: amberCellar.colors.primaryContainer,
  },
  guidelineStrip: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  guidelineText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  composerActions: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    paddingTop: 4,
  },
  composerActionsStacked: {
    flexDirection: "column",
  },
  cancelAction: {
    minHeight: 52,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelActionInline: {
    flex: 3,
  },
  cancelActionText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  submitAction: {
    minHeight: 52,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  submitActionInline: {
    flex: 7,
  },
  submitActionText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: amberCellar.colors.onPrimaryContainer,
  },
  warningBanner: {
    backgroundColor: "#93000a33",
    borderWidth: 1,
    borderColor: "#ffb4ab55",
    borderRadius: amberCellar.radii.md,
    padding: 14,
  },
  warningText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.error,
  },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.72 },
});
