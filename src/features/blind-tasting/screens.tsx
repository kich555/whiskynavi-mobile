import { useState, type ReactNode } from "react";
import { Alert, Platform, View } from "react-native";
import {
  router,
  useLocalSearchParams,
  usePreventRemove,
  type Href,
} from "expo-router";
import { randomUUID } from "expo-crypto";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/apis/generated/api";
import { ApiError } from "@/apis/mutator";
import {
  Action,
  Field,
  Heading,
  Label,
  Loading,
  Message,
  NavLink,
  RequireAuth,
  Screen,
  SurfaceLink,
  date,
  useTask,
} from "@/components/native/ui";
import { RichContent } from "@/components/native/rich-content";
import { positiveId } from "@/lib/callback-policy";
import { emptyDraft, type Draft } from "./model";
import {
  canWrite,
  decodeAnswers,
  encodeAnswers,
  gateLabels,
  noteKeys,
  noticeStatus,
  recruiting,
  restricted,
  statusLabels,
  validateAddress,
  validateDraft,
} from "./policy";
import { participation, reviewContext, tastingKey } from "./data";
import { NoteEditor, ReviewDisplay, ui } from "./review-ui";

function Boundary({
  loading,
  error,
  retry,
  children,
}: {
  loading: boolean;
  error: unknown;
  retry: () => unknown;
  children: ReactNode;
}) {
  if (loading) return <Loading variant="form" />;
  if (error)
    return (
      <>
        <Message error={error} />
        <Action
          title="다시 불러오기"
          onPress={() => {
            void retry();
          }}
        />
      </>
    );
  return children;
}
export function MemberScreen({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
function Navigation() {
  return (
    <View style={ui.wrap}>
      <NavLink href="/blind-tasting">회차 목록</NavLink>
      <NavLink href="/blind-tasting/me">내 참여 내역</NavLink>
    </View>
  );
}
function useId(key: string) {
  const params = useLocalSearchParams();
  return positiveId(params[key]);
}
function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: tastingKey });
}
export function NoticesScreen() {
  const [filter, setFilter] = useState("전체");
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: [...tastingKey, "notices"],
    queryFn: () => api.btMemberNotices().then((r) => r.data),
  });
  const filtered = (q.data ?? []).filter(
    (n) => n.id && (filter === "전체" || noticeStatus(n) === filter),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);
  return (
    <Screen
      title="블라인드 테이스팅"
      refresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <Navigation />
      <Label muted>정체를 모르는 한 잔, 나만의 감각으로 기록하세요.</Label>
      <View style={ui.wrap}>
        {["전체", "모집 중", "진행 중", "종료", "모집 예정"].map((v) => (
          <Action
            key={v}
            title={v}
            secondary={filter !== v}
            onPress={() => {
              setFilter(v);
              setPage(1);
            }}
          />
        ))}
      </View>
      <Boundary loading={q.isPending} error={q.error} retry={q.refetch}>
        {!filtered.length ? <Label muted>해당하는 회차가 없어요.</Label> : null}
        {filtered.slice((current - 1) * 10, current * 10).map((n) => (
          <SurfaceLink
            key={n.id}
            href={`/blind-tasting/notices/${n.id}`}
            style={ui.panel}
          >
            <Label muted>{noticeStatus(n)}</Label>
            <Heading>{n.title ?? "블라인드 테이스팅"}</Heading>
            <Label muted>모집 마감 {date(n.applyCloseAt)}</Label>
          </SurfaceLink>
        ))}
        {pages > 1 ? (
          <View style={ui.wrap}>
            <Action
              secondary
              title="이전"
              disabled={current === 1}
              onPress={() => setPage(current - 1)}
            />
            <Label>
              {current} / {pages}
            </Label>
            <Action
              secondary
              title="다음"
              disabled={current === pages}
              onPress={() => setPage(current + 1)}
            />
          </View>
        ) : null}
      </Boundary>
    </Screen>
  );
}
export function NoticeScreen() {
  const id = useId("noticeId");
  const q = useQuery({
    queryKey: [...tastingKey, "notice", id],
    enabled: !!id,
    queryFn: async () => {
      const [notice, apps, restrictions] = await Promise.all([
        api.btMemberNotice(id!),
        api.btMemberApplications(),
        api.btMemberRestrictions(),
      ]);
      return {
        notice: notice.data,
        app: apps.data.find(
          (a) => a.noticeId === id && a.status !== "CANCELLED",
        ),
        restricted: restrictions.data.some((r) => restricted(r)),
      };
    },
  });
  if (!id)
    return (
      <Screen title="잘못된 회차 주소입니다">
        <Navigation />
      </Screen>
    );
  const d = q.data;
  return (
    <Screen title={d?.notice.title ?? "회차 안내"}>
      <Navigation />
      <Boundary loading={q.isPending} error={q.error} retry={q.refetch}>
        {d ? (
          <>
            <Label>{noticeStatus(d.notice)}</Label>
            <Label muted>
              모집 {date(d.notice.applyOpenAt)} ~ {date(d.notice.applyCloseAt)}
            </Label>
            <Label muted>리뷰 마감 {date(d.notice.reviewDeadlineAt)}</Label>
            <RichContent html={d.notice.description ?? ""} />
            {d.notice.resultsPublic ? (
              <NavLink href={`/blind-tasting/notices/${id}/results`}>
                정체와 공개 리뷰 보기
              </NavLink>
            ) : null}
            {d.app?.id ? (
              <NavLink href={`/blind-tasting/me/${d.app.id}`}>
                신청한 회차 · 내 참여 내역
              </NavLink>
            ) : d.restricted ? (
              <Label>
                참여 제한 중입니다. 내 참여 내역에서 사유를 확인하세요.
              </Label>
            ) : recruiting(d.notice) ? (
              <ApplyForm noticeId={id} />
            ) : (
              <Label muted>현재 모집 중인 회차가 아닙니다.</Label>
            )}
          </>
        ) : null}
      </Boundary>
    </Screen>
  );
}
function ApplyForm({ noticeId }: { noticeId: number }) {
  const [address, setAddress] = useState({
    receiverName: "",
    receiverPhone: "",
    postalCode: "",
    address: "",
    addressDetail: "",
  });
  const [requestKey, setKey] = useState(randomUUID);
  const task = useTask();
  const refresh = useRefresh();
  const labels = {
    receiverName: "받는 분",
    receiverPhone: "연락처",
    postalCode: "우편번호",
    address: "주소",
    addressDetail: "상세 주소",
  };
  return (
    <View style={ui.panel}>
      <Heading>참여 신청</Heading>
      {(Object.keys(labels) as (keyof typeof address)[]).map((k) => (
        <Field
          key={k}
          label={labels[k]}
          value={address[k]}
          editable={!task.pending}
          keyboardType={
            k === "receiverPhone"
              ? "phone-pad"
              : k === "postalCode"
                ? "number-pad"
                : "default"
          }
          onChangeText={(v) => {
            setAddress({ ...address, [k]: v });
            setKey(randomUUID());
          }}
        />
      ))}
      <Message error={task.error} />
      <Action
        title="참여 신청"
        disabled={task.pending}
        onPress={() =>
          void task.run(async () => {
            const error = validateAddress(address);
            if (error) throw new Error(error);
            const notice = (await api.btMemberNotice(noticeId)).data;
            if (!recruiting(notice)) throw new Error("모집이 마감되었습니다.");
            const clean = Object.fromEntries(
              Object.entries(address).map(([k, v]) => [k, v.trim()]),
            ) as typeof address;
            const r = await api.btMemberApply(noticeId, clean, {
              headers: { "Idempotency-Key": requestKey },
            });
            await refresh();
            if (!r.data.id)
              throw new Error("내 참여 내역에서 신청 상태를 확인해 주세요.");
            router.replace(`/blind-tasting/me/${r.data.id}` as Href);
          })
        }
      />
    </View>
  );
}
export function ApplicationsScreen() {
  const q = useQuery({
    queryKey: [...tastingKey, "applications"],
    queryFn: async () => {
      const [apps, restrictions, notices] = await Promise.all([
        api.btMemberApplications(),
        api.btMemberRestrictions(),
        api.btMemberNotices(),
      ]);
      return {
        apps: apps.data,
        restrictions: restrictions.data,
        notices: notices.data,
      };
    },
  });
  return (
    <Screen
      title="내 블라인드 테이스팅"
      refresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <Navigation />
      <Boundary loading={q.isPending} error={q.error} retry={q.refetch}>
        {q.data?.restrictions
          .filter((r) => restricted(r))
          .map((r) => (
            <View key={r.id} style={ui.panel}>
              <Heading>참여 제한</Heading>
              <Label>{r.userReason ?? "관리자에게 문의해 주세요."}</Label>
              <Label muted>종료 {date(r.endsAt)}</Label>
            </View>
          ))}
        {q.data && !q.data.apps.length ? (
          <Label muted>아직 신청한 회차가 없어요.</Label>
        ) : null}
        {q.data?.apps
          .filter((a) => a.id)
          .map((a) => (
            <SurfaceLink
              key={a.id}
              href={`/blind-tasting/me/${a.id}`}
              style={ui.panel}
            >
              <Heading>
                {q.data.notices.find((n) => n.id === a.noticeId)?.title ??
                  `참여 #${a.id}`}
              </Heading>
              <Label>{statusLabels[a.status ?? ""] ?? "상태 확인 중"}</Label>
              <Label muted>{date(a.appliedAt)}</Label>
            </SurfaceLink>
          ))}
      </Boundary>
    </Screen>
  );
}
export function ParticipationScreen() {
  const id = useId("applicationId");
  const refresh = useRefresh();
  const task = useTask();
  const [reason, setReason] = useState("");
  const q = useQuery({
    queryKey: [...tastingKey, "participation", id],
    enabled: !!id,
    queryFn: async () => {
      const context = await participation(id!);
      const shipments = (await api.btMemberShipments(id!)).data;
      return { ...context, shipments };
    },
  });
  if (!id)
    return (
      <Screen title="잘못된 참여 주소입니다">
        <Navigation />
      </Screen>
    );
  const d = q.data;
  return (
    <Screen
      title={d?.notice.title ?? "내 참여 내역"}
      refresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <Navigation />
      <Boundary loading={q.isPending} error={q.error} retry={q.refetch}>
        {d ? (
          <>
            <Label>{statusLabels[d.app.status ?? ""] ?? "상태 확인 중"}</Label>
            <Label muted>리뷰 마감 {date(d.notice.reviewDeadlineAt)}</Label>
            <View style={ui.panel}>
              <Heading>배송 정보</Heading>
              <Label>
                {d.app.receiverName} · {d.app.receiverPhone}
              </Label>
              <Label>
                ({d.app.postalCode}) {d.app.address} {d.app.addressDetail}
              </Label>
              {!d.shipments.length ? (
                <Label muted>등록된 배송 정보가 없어요.</Label>
              ) : null}
              {d.shipments.map((s) => (
                <View key={s.id}>
                  <Label>
                    {statusLabels[s.status ?? ""] ?? "배송 확인 중"} ·{" "}
                    {s.carrier} {s.trackingNumber}
                  </Label>
                  <Label muted>
                    발송 {date(s.dispatchedAt)} · 도착 {date(s.deliveredAt)}
                  </Label>
                </View>
              ))}
            </View>
            <Heading>내 샘플</Heading>
            {!d.allocations.length ? (
              <Label muted>배분 확정 후 샘플이 표시됩니다.</Label>
            ) : null}
            {d.allocations
              .filter((a) => a.id)
              .map((a) => (
                <View key={a.id} style={ui.panel}>
                  <Heading>{a.blindCode ?? "블라인드 샘플"}</Heading>
                  <Label muted>
                    {gateLabels[a.writingGate ?? ""] ?? "상태 확인 중"}
                  </Label>
                  {a.exempted || a.adminCompleted ? (
                    <Label>
                      {a.exempted ? "작성 의무 면제" : "관리자 완료 처리"}
                    </Label>
                  ) : null}
                  <NavLink href={`/blind-tasting/me/${id}/reviews/${a.id}`}>
                    내 리뷰 확인·작성
                  </NavLink>
                  {d.shipments.some((s) => s.dispatchedAt) &&
                  d.notice.status !== "CANCELLED" &&
                  d.app.status !== "CANCELLED" &&
                  a.writingGate !== "INCIDENT_BLOCKED" ? (
                    <IncidentForm applicationId={id} allocationId={a.id!} />
                  ) : null}
                </View>
              ))}
            {d.notice.resultsPublic ? (
              <NavLink href={`/blind-tasting/notices/${d.notice.id}/results`}>
                공개 결과 보기
              </NavLink>
            ) : null}
            {recruiting(d.notice) &&
            d.app.status === "APPLIED" &&
            d.app.version !== undefined ? (
              <View style={ui.panel}>
                <Field
                  label="취소 사유"
                  value={reason}
                  maxLength={500}
                  editable={!task.pending}
                  onChangeText={setReason}
                />
                <Message error={task.error} />
                <Action
                  title="참여 취소"
                  secondary
                  disabled={task.pending}
                  onPress={() =>
                    void task.run(async () => {
                      if (!reason.trim())
                        throw new Error("취소 사유를 입력해 주세요.");
                      if (!(await confirmTasting("참여를 취소할까요?"))) return;
                      const current = await participation(id);
                      if (
                        current.app.status !== "APPLIED" ||
                        !recruiting(current.notice)
                      )
                        throw new Error("현재 취소할 수 없는 신청입니다.");
                      await api.btMemberCancel(id, {
                        expectedVersion: d.app.version!,
                        reason: reason.trim(),
                      });
                      await refresh();
                    })
                  }
                />
              </View>
            ) : null}
          </>
        ) : null}
      </Boundary>
    </Screen>
  );
}
function IncidentForm({
  applicationId,
  allocationId,
}: {
  applicationId: number;
  allocationId: number;
}) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [key, setKey] = useState(randomUUID);
  const [sent, setSent] = useState(false);
  const task = useTask();
  const refresh = useRefresh();
  if (sent) return <Label>배송 사고가 접수되었습니다.</Label>;
  return (
    <View style={{ gap: 12 }}>
      <Action secondary title="배송 사고 신고" onPress={() => setOpen(!open)} />
      {open ? (
        <>
          <Field
            label="사고 내용"
            multiline
            value={description}
            maxLength={500}
            editable={!task.pending}
            onChangeText={(v) => {
              setDescription(v);
              setKey(randomUUID());
            }}
          />
          <Message error={task.error} />
          <Action
            title="신고 접수"
            disabled={task.pending}
            onPress={() =>
              void task.run(async () => {
                if (!description.trim())
                  throw new Error("사고 내용을 입력해 주세요.");
                const own = await participation(applicationId);
                if (!own.allocations.some((a) => a.id === allocationId))
                  throw new Error("내 샘플을 확인할 수 없습니다.");
                await api.btMemberIncident(
                  allocationId,
                  { description: description.trim() },
                  { headers: { "Idempotency-Key": key } },
                );
                setSent(true);
                await refresh();
              })
            }
          />
        </>
      ) : null}
    </View>
  );
}
export function ReviewScreen() {
  const applicationId = useId("applicationId"),
    allocationId = useId("allocationId");
  const q = useQuery({
    queryKey: [...tastingKey, "review", applicationId, allocationId],
    enabled: !!applicationId && !!allocationId,
    queryFn: () => reviewContext(applicationId!, allocationId!),
  });
  if (!applicationId || !allocationId)
    return (
      <Screen title="잘못된 리뷰 주소입니다">
        <Navigation />
      </Screen>
    );
  return (
    <Screen title="테이스팅 노트">
      <Message error={q.data ? q.error : null} />
      <Boundary
        loading={q.isPending}
        error={q.data ? null : q.error}
        retry={q.refetch}
      >
        {q.data ? (
          <ReviewForm
            key={`${applicationId}-${allocationId}`}
            applicationId={applicationId}
            allocationId={allocationId}
            context={q.data}
          />
        ) : null}
      </Boundary>
    </Screen>
  );
}
function ReviewForm({
  applicationId,
  allocationId,
  context,
}: {
  applicationId: number;
  allocationId: number;
  context: Awaited<ReturnType<typeof reviewContext>>;
}) {
  const initial = context.review
    ? decodeAnswers(context.review.answersJson, context.review.formVersion)
    : emptyDraft();
  const [draft, setDraft] = useState<Draft>(initial ?? emptyDraft());
  const [version, setVersion] = useState(context.review?.version ?? 0);
  const [key, setKey] = useState(randomUUID);
  const [submitted, setSubmitted] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [dirty, setDirty] = useState(false);
  usePreventRemove(dirty, ({ repeat }) => {
    void confirmTasting("저장하지 않은 리뷰가 있습니다. 나갈까요?").then(
      (leave) => {
        if (leave) {
          setDirty(false);
          repeat();
        }
      },
    );
  });
  const [message, setMessage] = useState("");
  const task = useTask();
  const refresh = useRefresh();
  if (!initial)
    return (
      <>
        <Heading>다른 양식으로 작성된 리뷰</Heading>
        <Label>기존 원문을 보존하기 위해 수정할 수 없습니다.</Label>
        <Label>{context.review?.answersJson ?? "내용 없음"}</Label>
      </>
    );
  const locked =
    submitted ||
    !canWrite(context.app, context.allocation, context.notice, context.review);
  async function persist(submit: boolean) {
    const error = validateDraft(draft, submit);
    if (error) throw new Error(error);
    if (
      submit &&
      !(await confirmTasting(
        "리뷰를 제출할까요? 제출 후에는 수정할 수 없습니다.",
      ))
    )
      return;
    const current = await reviewContext(applicationId, allocationId);
    if ((current.review?.version ?? 0) !== version) {
      setConflict(true);
      throw new ApiError(
        409,
        "다른 곳에서 리뷰가 변경되었습니다. 입력 내용은 유지됩니다.",
      );
    }
    if (
      !canWrite(current.app, current.allocation, current.notice, current.review)
    )
      throw new Error("리뷰를 수정할 수 없는 상태입니다.");
    const body = {
      formVersion: "json-v0",
      expectedVersion: version,
      answersJson: encodeAnswers(draft),
    };
    const r = await (
      submit
        ? api.btMemberSubmitReview(allocationId, body, {
            headers: { "Idempotency-Key": key },
          })
        : api.btMemberSaveReview(allocationId, body)
    ).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 409) setConflict(true);
      throw error;
    });
    if (r.data.version === undefined)
      throw new Error("저장 결과를 확인할 수 없습니다. 다시 불러와 주세요.");
    setVersion(r.data.version);
    setKey(randomUUID());
    setSubmitted(submit);
    setDirty(false);
    setMessage(submit ? "리뷰를 제출했습니다." : "임시저장했습니다.");
    await refresh();
  }
  return (
    <View style={{ gap: 20 }}>
      <Heading>{context.allocation.blindCode ?? "블라인드 샘플"}</Heading>
      <Label muted>리뷰 마감 {date(context.notice.reviewDeadlineAt)}</Label>
      {context.notice.resultsPublic ? (
        <Label>
          정체가 공개된 회차입니다. 제출 시 공개 후 작성으로 기록됩니다.
        </Label>
      ) : null}
      {context.review?.hidden ? (
        <Label>
          비공개 처리:{" "}
          {context.review.hideReason ?? "관리자에게 문의해 주세요."}
        </Label>
      ) : null}
      {locked ? (
        <>
          <Label>
            {submitted || context.review?.status === "SUBMITTED"
              ? "제출 완료 · 수정할 수 없습니다."
              : (gateLabels[context.allocation.writingGate ?? ""] ??
                "현재 작성할 수 없습니다.")}
          </Label>
          <ReviewDisplay draft={draft} />
        </>
      ) : (
        <>
          {noteKeys.map((name) => (
            <NoteEditor
              key={name}
              name={name}
              note={draft[name]}
              disabled={task.pending}
              onChange={(n) => {
                setDraft({ ...draft, [name]: n });
                setDirty(true);
                setKey(randomUUID());
                setMessage("");
              }}
            />
          ))}
          <Message error={task.error} />
          {message ? <Label>{message}</Label> : null}
          {conflict ? (
            <Action
              secondary
              title="서버의 최신 리뷰 불러오기"
              disabled={task.pending}
              onPress={() =>
                void task.run(async () => {
                  if (
                    !(await confirmTasting(
                      "현재 입력을 버리고 최신 리뷰를 불러올까요?",
                    ))
                  )
                    return;
                  const c = await reviewContext(applicationId, allocationId);
                  const next = c.review
                    ? decodeAnswers(c.review.answersJson, c.review.formVersion)
                    : emptyDraft();
                  if (!next) throw new Error("지원하지 않는 리뷰 형식입니다.");
                  setConflict(false);
                  setSubmitted(c.review?.status === "SUBMITTED");
                  setDraft(next);
                  setDirty(false);
                  setVersion(c.review?.version ?? 0);
                  setKey(randomUUID());
                  await refresh();
                })
              }
            />
          ) : null}
          <Action
            secondary
            title="임시저장"
            disabled={task.pending || conflict}
            onPress={() => void task.run(() => persist(false))}
          />
          <Action
            title="리뷰 제출"
            disabled={task.pending || conflict}
            onPress={() => void task.run(() => persist(true))}
          />
        </>
      )}
      <Action
        secondary
        title="내 샘플 목록"
        onPress={() =>
          router.replace(`/blind-tasting/me/${applicationId}` as Href)
        }
      />
    </View>
  );
}
export function ResultsScreen() {
  const id = useId("noticeId");
  const q = useQuery({
    queryKey: [...tastingKey, "results", id],
    enabled: !!id,
    queryFn: async () => {
      const notice = (await api.btMemberNotice(id!)).data;
      if (!notice.resultsPublic) return { notice, samples: [], reviews: [] };
      const [samples, reviews] = await Promise.all([
        api.btMemberRevealedSamples(id!),
        api.btMemberResults(id!),
      ]);
      return { notice, samples: samples.data, reviews: reviews.data };
    },
  });
  if (!id)
    return (
      <Screen title="잘못된 회차 주소입니다">
        <Navigation />
      </Screen>
    );
  return (
    <Screen title="공개 결과">
      <Boundary loading={q.isPending} error={q.error} retry={q.refetch}>
        {q.data && !q.data.notice.resultsPublic ? (
          <Label>아직 결과가 공개되지 않았어요.</Label>
        ) : null}
        {q.data?.notice.resultsPublic && !q.data.samples.length ? (
          <Label>공개된 샘플 정보가 없어요.</Label>
        ) : null}
        {q.data?.samples.map((s) => (
          <View key={s.noticeSampleId} style={ui.panel}>
            <Label muted>{s.blindCode}</Label>
            <Heading>{s.name ?? "공개 샘플"}</Heading>
            {!q.data.reviews.some((r) => r.blindCode === s.blindCode) ? (
              <Label muted>공개된 리뷰가 없어요.</Label>
            ) : null}
            {q.data.reviews
              .filter((r) => r.blindCode === s.blindCode)
              .map((r) => {
                const draft = decodeAnswers(r.answersJson, r.formVersion);
                return (
                  <View key={r.id} style={{ gap: 12 }}>
                    <Heading>{r.nickname ?? "참여자"}</Heading>
                    <Label muted>
                      {date(r.submittedAt)} ·{" "}
                      {r.timing === "POST_REVEAL"
                        ? "공개 후 작성"
                        : r.timing === "LATE_PRE_REVEAL"
                          ? "마감 후 작성"
                          : "제출 리뷰"}
                    </Label>
                    {draft ? (
                      <ReviewDisplay draft={draft} />
                    ) : (
                      <Label muted>이전 양식의 리뷰입니다.</Label>
                    )}
                  </View>
                );
              })}
          </View>
        ))}
      </Boundary>
    </Screen>
  );
}

function confirmTasting(message: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert(
      "블라인드 테이스팅",
      message,
      [
        { text: "돌아가기", style: "cancel", onPress: () => resolve(false) },
        { text: "확인", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
