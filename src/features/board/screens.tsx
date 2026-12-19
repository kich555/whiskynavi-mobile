import { AnimatedDisclosure } from "@/components/native/disclosure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MessageSquare, Ellipsis, CornerDownRight } from "lucide-react-native";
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
  EditorialEyebrow,
  Field,
  FilterChip,
  Heading,
  Loading,
  Message,
  NavLink,
  InfiniteList,
  RequireAuth,
  Screen,
  Sheet,
  SurfaceCard,
  confirmAction,
  date,
  styles,
  useTask,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { RichContent } from "@/components/native/rich-content";
import { Editor } from "@/components/native/editor";
import { useSession } from "@/lib/providers";
import { plainText } from "@/lib/content";

export { BoardScreen } from "./board-feed";

function shortDate(value?: string) {
  return value ? value.slice(0, 10).replaceAll("-", ".") : "-";
}

function Comment({
  comment,
  board,
  postId,
  postAuthorId,
  userId,
  depth = 0,
  refresh,
}: {
  comment: CommentResponse;
  board: string;
  postId: number;
  postAuthorId?: number;
  userId?: number;
  depth?: number;
  refresh: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(comment.content ?? "");
  const [reply, setReply] = useState("");
  const [replyOpen, setReplyOpen] = useState(false);
  const task = useTask();
  const isPostAuthor =
    postAuthorId != null && comment.authorId === postAuthorId;
  const authorName = comment.authorNickname || "작성자";
  const isReply = depth > 0;
  return (
    <View style={isReply ? boardStyles.replyCard : boardStyles.commentCard}>
      <View style={boardStyles.commentHeader}>
        <View style={boardStyles.commentAuthorRow}>
          <View style={boardStyles.commentAvatar} accessible={false}>
            <Text style={boardStyles.commentAvatarInitial}>
              {Array.from(authorName)[0]}
            </Text>
          </View>
          <Text style={boardStyles.commentAuthor} numberOfLines={1}>
            {authorName}
          </Text>
          {isPostAuthor ? <Badge label="작성자" tone="secondary" /> : null}
          {comment.authorAdmin ? <Badge label="관리자" tone="primary" /> : null}
        </View>
        <Text style={boardStyles.commentDate}>
          {shortDate(comment.createdAt)}
        </Text>
      </View>
      {editing ? (
        <View style={boardStyles.editBlock}>
          <Field
            label="댓글 수정"
            value={text}
            onChangeText={setText}
            multiline
          />
          <Action
            title="수정 저장"
            disabled={task.pending || !text.trim()}
            onPress={() =>
              void task.run(async () => {
                await putApiBoardsBoardidPostsPostidCommentsCommentid(
                  board,
                  postId,
                  comment.id!,
                  { content: text },
                );
                setEditing(false);
                refresh();
              })
            }
          />
        </View>
      ) : (
        <Text selectable style={boardStyles.commentBody}>
          {comment.content}
        </Text>
      )}
      <View style={boardStyles.commentFooter}>
        {userId ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={replyOpen ? "답글 닫기" : "답글 쓰기"}
            accessibilityState={{ expanded: replyOpen }}
            aria-expanded={replyOpen}
            onPress={() => setReplyOpen(!replyOpen)}
            style={({ pressed }) => [
              boardStyles.replyToggle,
              pressed && boardStyles.pressed,
            ]}
          >
            <CornerDownRight size={13} color={amberCellar.colors.secondary} />
            <Text style={boardStyles.replyToggleText}>
              {replyOpen ? "답글 닫기" : "답글 쓰기"}
            </Text>
          </Pressable>
        ) : null}
        {userId === comment.authorId ? (
          <View style={boardStyles.ownerActions}>
            <Action
              secondary
              size="compact"
              title={editing ? "수정 닫기" : "댓글 수정"}
              onPress={() => setEditing(!editing)}
            />
            <Action
              secondary
              size="compact"
              title="댓글 삭제"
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
                      refresh();
                    }),
                )
              }
            />
          </View>
        ) : null}
      </View>
      {userId ? (
        <AnimatedDisclosure expanded={replyOpen} contentStyle={{ gap: 10 }}>
          <View style={boardStyles.replyComposer}>
            <Field
              label="답글"
              placeholder="답글을 입력해 주세요"
              value={reply}
              onChangeText={setReply}
            />
            <Action
              secondary
              title="답글 등록"
              disabled={task.pending || !reply.trim()}
              onPress={() =>
                void task.run(async () => {
                  await postApiBoardsBoardidPostsPostidComments(board, postId, {
                    content: reply,
                    parentCommentId: comment.id,
                  });
                  setReply("");
                  refresh();
                })
              }
            />
          </View>
        </AnimatedDisclosure>
      ) : null}
      {comment.replies && comment.replies.length > 0 ? (
        <View style={boardStyles.repliesThread}>
          {comment.replies.map((item) => (
            <Comment
              key={item.id}
              comment={item}
              board={board}
              postId={postId}
              postAuthorId={postAuthorId}
              userId={userId}
              depth={depth + 1}
              refresh={refresh}
            />
          ))}
        </View>
      ) : null}
      <Message error={task.error} />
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
  const task = useTask();
  const client = useQueryClient();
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
    enabled: valid,
  });
  const comments = useQuery({
    queryKey: ["comments", board, id],
    queryFn: () => getApiBoardsBoardidPostsPostidComments(board, id),
    enabled: valid && !announcement,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["comments", board, id] });
  };
  const viewed = useRef("");
  useEffect(() => {
    const key = `${board}/${id}`;
    if (announcement || !valid || viewed.current === key) return;
    viewed.current = key;
    void postApiBoardsBoardidPostsPostidViews(board, id).catch(() => {});
  }, [board, id, announcement, valid]);
  const post = query.data;
  const postAuthorId = post && "authorId" in post ? post.authorId : undefined;
  const postAuthorName =
    post && "authorNickname" in post && post.authorNickname
      ? post.authorNickname
      : "위스키내비";
  const postAuthorAdmin =
    Boolean(announcement) ||
    Boolean(post && "authorAdmin" in post && post.authorAdmin);
  const postCategoryLabel = announcement
    ? "공지사항"
    : post && "postType" in post && post.postType?.name
      ? post.postType.name
      : board === "news"
        ? "위스키 소식"
        : "커뮤니티";
  const commentCount = comments.data?.data.length ?? 0;
  return (
    <InfiniteList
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
          <NavLink
            href={board === "global" ? "/notices" : `/board/${board}`}
            dismissTo
          >
            목록으로
          </NavLink>
          {query.isLoading ? <Loading variant="article" /> : null}
          {post ? (
            <View testID="post-original" style={boardStyles.original}>
              <View style={boardStyles.originalTopRow}>
                <Badge
                  label={postCategoryLabel}
                  tone={announcement ? "primary" : "secondary"}
                />
                {!announcement &&
                me.data?.data.roles?.some((role) =>
                  ["ROLE_ADMIN", "ROLE_SUPER_ADMIN"].includes(role),
                ) ? (
                  <View style={{ flexShrink: 0 }}>
                    <AdminActions board={board} post={post as PostResponse} />
                  </View>
                ) : null}
              </View>
              <Text accessibilityRole="header" style={boardStyles.postTitle}>
                {post.title}
              </Text>
              <View style={boardStyles.postMetaBar}>
                <View style={boardStyles.postAvatar} accessible={false}>
                  <Text style={boardStyles.postAvatarInitial}>
                    {Array.from(postAuthorName)[0]}
                  </Text>
                </View>
                <View style={boardStyles.postMetaInfo}>
                  <View style={boardStyles.postAuthorLine}>
                    <Text style={boardStyles.postAuthorName}>
                      {postAuthorName}
                    </Text>
                    {postAuthorAdmin ? (
                      <Badge label="관리자" tone="primary" />
                    ) : null}
                  </View>
                  <Text style={boardStyles.postDate}>
                    {date(post.createdAt)}
                  </Text>
                </View>
              </View>
              <View style={boardStyles.postBody}>
                <RichContent html={post.content} />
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
                            await deleteApiBoardsBoardidPostsPostid(board, id);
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
            <View testID="comments-section" style={boardStyles.commentsHeader}>
              <MessageSquare
                size={18}
                color={amberCellar.colors.primaryContainer}
              />
              <Text
                accessibilityRole="header"
                style={boardStyles.commentsHeading}
              >
                댓글{" "}
                <Text style={boardStyles.commentsCount}>{commentCount}</Text>
              </Text>
            </View>
          ) : null}
          <Message error={comments.error} />
        </View>
      }
      renderItem={(item) => (
        <Comment
          comment={item}
          board={board}
          postId={id}
          postAuthorId={postAuthorId}
          userId={me.data?.data.id}
          refresh={refresh}
        />
      )}
      footer={
        <>
          {!announcement && post ? (
            <View style={boardStyles.composer}>
              {signedIn ? (
                <>
                  <Field
                    label="댓글 내용"
                    placeholder="위스키 이야기를 함께 나눠보세요"
                    multiline
                    value={comment}
                    onChangeText={setComment}
                  />
                  <Action
                    title="댓글 등록"
                    disabled={task.pending || !comment.trim()}
                    onPress={() =>
                      void task.run(async () => {
                        await postApiBoardsBoardidPostsPostidComments(
                          board,
                          id,
                          {
                            content: comment,
                          },
                        );
                        setComment("");
                        refresh();
                      })
                    }
                  />
                </>
              ) : (
                <View style={boardStyles.guestPrompt}>
                  <Text style={boardStyles.guestPromptText}>
                    로그인하면 댓글과 답글을 남길 수 있어요.
                  </Text>
                  <NavLink href="/sign-in">로그인하고 댓글 쓰기</NavLink>
                </View>
              )}
            </View>
          ) : null}
          <Message error={task.error} />
        </>
      }
    />
  );
}

function PostForm({ board, post }: { board: string; post?: PostResponse }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [type, setType] = useState(post?.postType?.code);
  const task = useTask();
  const client = useQueryClient();
  const info = useQuery({
    queryKey: ["board", board],
    queryFn: () => getApiBoardsBoardid(board),
  });
  const me = useQuery({ queryKey: ["me"], queryFn: () => getApiUsersMe() });
  const restricted = me.data?.data.isPostCreationRestricted;
  const owner = !post || me.data?.data.id === post.authorId;
  if (info.isLoading || me.isLoading)
    return (
      <Screen title={post ? "게시글 수정" : "글쓰기"}>
        <Loading variant="form" />
      </Screen>
    );
  return (
    <Screen title={post ? "게시글 수정" : "글쓰기"}>
      <EditorialEyebrow>{post ? "EDIT POST" : "NEW POST"}</EditorialEyebrow>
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
      <SurfaceCard style={boardStyles.formCard}>
        <Field
          label="제목"
          placeholder="제목을 입력해 주세요"
          value={title}
          maxLength={200}
          onChangeText={setTitle}
        />
        {info.data?.data.postTypes?.length ? (
          <View style={boardStyles.categoryBlock}>
            <Text style={boardStyles.sectionLabel}>카테고리</Text>
            <View style={styles.row}>
              {info.data.data.postTypes.map((item) => (
                <FilterChip
                  key={item.code}
                  selected={item.code === type}
                  label={item.name ?? item.code ?? "분류"}
                  onPress={() => setType(item.code)}
                />
              ))}
            </View>
          </View>
        ) : null}
      </SurfaceCard>
      <SurfaceCard style={boardStyles.formCard}>
        <Editor initial={post?.content} onChange={setContent} />
      </SurfaceCard>
      <Action
        title="저장"
        disabled={
          task.pending ||
          me.isPending ||
          !owner ||
          Boolean(restricted) ||
          !title.trim() ||
          (!plainText(content) && !/<img\b/i.test(content))
        }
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
            await client.invalidateQueries({ queryKey: ["board-list", board] });
            await client.invalidateQueries({
              queryKey: ["post", board, data.id],
            });
            router.replace(`/board/${board}/posts/${data.id}` as never);
          })
        }
      />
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
        accessibilityRole="button"
        accessibilityLabel="게시글 관리"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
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
        <Ellipsis size={20} color={amberCellar.colors.onSurfaceVariant} />
      </Pressable>
      <Sheet
        visible={open}
        title="게시글 관리"
        onDismiss={() => setOpen(false)}
      >
        <Heading>분류 변경</Heading>
        {info.data?.data.postTypes
          ?.filter((type) => type.usages?.includes("POST"))
          .map((type) => (
            <Action
              key={type.id}
              secondary
              title={type.name ?? "분류"}
              disabled={task.pending || !boardId || !type.id}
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
        <Message error={task.error ?? info.error} />
      </Sheet>
    </>
  );
}

const boardStyles = StyleSheet.create({
  detailHeader: {
    gap: 12,
    paddingBottom: 6,
  },
  original: {
    padding: 20,
    gap: 16,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
  },
  originalTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  postTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 22,
    lineHeight: 32,
    color: amberCellar.colors.onSurface,
  },
  postMetaBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#53443840",
  },
  postAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  postAvatarInitial: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    color: amberCellar.colors.secondary,
  },
  postMetaInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  postAuthorLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  postAuthorName: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  postDate: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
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
    gap: 8,
    marginTop: 12,
    paddingTop: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
  },
  commentsHeading: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
  },
  commentsCount: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.primaryContainer,
    ...tabularNums,
  },
  commentCard: {
    padding: 16,
    gap: 10,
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
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderLeftWidth: 2,
    borderLeftColor: amberCellar.colors.outlineVariant,
  },
  repliesThread: {
    marginTop: 4,
    paddingLeft: 10,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: amberCellar.colors.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  commentAvatarInitial: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 11,
    color: amberCellar.colors.secondary,
  },
  commentAuthor: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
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
  },
  replyToggle: {
    minHeight: 44,
    minWidth: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
  },
  replyToggleText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
  },
  ownerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editBlock: {
    gap: 10,
  },
  replyComposer: {
    gap: 10,
    paddingTop: 6,
  },
  composer: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 16,
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    gap: 12,
    marginTop: 6,
  },
  guestPrompt: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: "center",
    gap: 4,
  },
  guestPromptText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  formCard: {
    padding: 18,
    gap: 16,
  },
  categoryBlock: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.outline,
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
  pressed: { opacity: 0.7 },
});
