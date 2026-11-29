import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "../src/apis/mutator";
import {
  participation,
  reviewContext,
} from "../src/features/blind-tasting/data";
const mocks = vi.hoisted(() => ({
  apps: vi.fn(),
  allocations: vi.fn(),
  notice: vi.fn(),
  review: vi.fn(),
}));
vi.mock("../src/apis/generated/api", () => ({
  btMemberApplications: mocks.apps,
  btMemberAllocations: mocks.allocations,
  btMemberNotice: mocks.notice,
  btMemberOwnReview: mocks.review,
}));
vi.mock("../src/apis/mutator", () => ({
  ApiError: class extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  },
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.apps.mockResolvedValue({ data: [{ id: 1, noticeId: 2 }] });
  mocks.allocations.mockResolvedValue({ data: [{ id: 3 }] });
  mocks.notice.mockResolvedValue({ data: { id: 2 } });
  mocks.review.mockResolvedValue({ data: { version: 1 } });
});
it("never requests allocation data for an unowned application", async () => {
  await expect(participation(9)).rejects.toThrow("내 참여");
  expect(mocks.allocations).not.toHaveBeenCalled();
});
it("never reads a review outside the owned allocation list", async () => {
  await expect(reviewContext(1, 9)).rejects.toThrow("내 샘플");
  expect(mocks.review).not.toHaveBeenCalled();
});
it("only a 404 is considered a new review", async () => {
  mocks.review.mockRejectedValue(new ApiError(404, "없음"));
  expect((await reviewContext(1, 3)).review).toBeNull();
  mocks.review.mockRejectedValue(new ApiError(503, "일시 장애"));
  await expect(reviewContext(1, 3)).rejects.toThrow("일시 장애");
});
