import { test, expect } from "./fixtures";
test("first-time guest sees an empty cart without requesting an unidentified cart", async ({
  page,
}) => {
  let reads = 0;
  await page.route("**/api/carts/current", (route) => {
    reads++;
    return route.fulfill({
      status: 400,
      json: { error: "장바구니 토큰은 필수입니다." },
    });
  });
  await page.goto("/general-items/cart");
  await expect(
    page.getByText("장바구니에 담긴 상품이 없습니다.", { exact: true }),
  ).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(reads).toBe(0);
  await expect(page.getByText("주문 요약", { exact: true })).toBeVisible();
  await expect(page.getByText("0원", { exact: true })).toHaveCount(3);
});
