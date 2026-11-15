import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  token: vi.fn(),
  current: vi.fn(),
  create: vi.fn(),
  quote: vi.fn(),
}));
vi.mock("@/lib/session", () => ({ session: { get: mocks.get } }));
vi.mock("@/lib/storage", () => ({ storage: { get: mocks.token } }));
vi.mock("@/apis/generated/api", () => ({
  getCurrent: mocks.current,
  getOrCreate: mocks.create,
  quote: mocks.quote,
}));
import { readCart, readCartQuote } from "../src/features/catalog/cart";
import { ApiError } from "../src/apis/mutator";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.current.mockResolvedValue({ data: { items: [] } });
});
it("does not request or create an unidentified guest cart", async () => {
  expect(await readCart()).toEqual({ items: [] });
  expect((await readCartQuote()).data.totalPrice).toBe(0);
  expect(mocks.current).not.toHaveBeenCalled();
  expect(mocks.create).not.toHaveBeenCalled();
  expect(mocks.quote).not.toHaveBeenCalled();
});
it("prepares a member cart before reading", async () => {
  mocks.get.mockReturnValue({ accessToken: "member" });
  await readCart();
  expect(mocks.create).toHaveBeenCalledOnce();
  expect(mocks.create.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.current.mock.invocationCallOrder[0],
  );
});
it("uses an existing guest cart", async () => {
  mocks.token.mockResolvedValue("cart");
  await readCart();
  expect(mocks.current).toHaveBeenCalledOnce();
  expect(mocks.create).not.toHaveBeenCalled();
});
it("treats the web missing-cart contract as empty", async () => {
  mocks.token.mockResolvedValue("expired");
  mocks.current.mockRejectedValue(
    new ApiError(400, "error", "장바구니를 찾을 수 없습니다."),
  );
  expect(await readCart()).toEqual({ items: [] });
});
it.each([400, 401, 403, 500])(
  "preserves unrelated %s errors",
  async (status) => {
    mocks.token.mockResolvedValue("cart");
    mocks.current.mockRejectedValue(new ApiError(status, "other"));
    await expect(readCart()).rejects.toThrow("other");
  },
);
it("normalizes an empty quote and preserves failed quote requests", async () => {
  mocks.token.mockResolvedValue("cart");
  mocks.quote.mockResolvedValue({
    data: { items: [], shippingFee: 3000, totalPrice: 3000 },
  });
  expect((await readCartQuote()).data.totalPrice).toBe(0);
  mocks.quote.mockRejectedValue(new ApiError(500, "failure"));
  await expect(readCartQuote()).rejects.toThrow("failure");
});
