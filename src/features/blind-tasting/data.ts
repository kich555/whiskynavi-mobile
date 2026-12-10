import {
  btMemberApplications,
  btMemberAllocations,
  btMemberNotice,
  btMemberOwnReview,
} from "@/apis/generated/api";
import { ApiError } from "@/apis/mutator";
export const tastingKey = ["blind-tasting"] as const;
export async function participation(id: number) {
  const applications = (await btMemberApplications()).data;
  const app = applications.find((a) => a.id === id);
  if (!app?.noticeId) throw new Error("내 참여 내역을 찾을 수 없습니다.");
  const [allocations, notice] = await Promise.all([
    btMemberAllocations(id),
    btMemberNotice(app.noticeId),
  ]);
  return { app, allocations: allocations.data, notice: notice.data };
}
export async function reviewContext(
  applicationId: number,
  allocationId: number,
) {
  const context = await participation(applicationId);
  const allocation = context.allocations.find((a) => a.id === allocationId);
  if (!allocation) throw new Error("내 샘플을 찾을 수 없습니다.");
  const review = await btMemberOwnReview(allocationId)
    .then((r) => r.data)
    .catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    });
  return { ...context, allocation, review };
}
