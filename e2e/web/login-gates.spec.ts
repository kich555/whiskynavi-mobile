import { test, expect } from "./fixtures";

for (const path of [
  "/reservation",
  "/my-page",
  "/my-page/orders",
  "/my-page/inquiries",
  "/blind-tasting",
]) {
  test(`guest has one inline login action without a modal: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const action = page.getByRole("button", {
      name: "로그인하고 계속하기",
      exact: true,
    });
    await expect(action).toBeVisible();
    await expect(action).toHaveCount(1);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await action.click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("callbackUrl"))
      .toBe(path);
    await page.goBack();
    await expect(action).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

for (const path of [
  "/reservation?source=guest",
  "/my-page/orders?status=all",
]) {
  test(`login returns to the protected destination including query: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page
      .getByRole("button", { name: "로그인하고 계속하기", exact: true })
      .click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("callbackUrl"))
      .toBe(path);
    await page
      .getByRole("textbox", { name: "이메일 주소", exact: true })
      .fill("rn@example.test");
    await page.getByLabel("비밀번호", { exact: true }).fill("mobile-e2e-123");
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await expect(page).toHaveURL(
      new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"),
    );
    await expect(
      page.getByRole("button", { name: "로그인하고 계속하기", exact: true }),
    ).toHaveCount(0);
  });
}

test("signup and password reset preserve the protected destination", async ({
  page,
}) => {
  const destination = "/my-page/orders?status=all";
  await page.goto(destination);
  await page
    .getByRole("button", { name: "로그인하고 계속하기", exact: true })
    .click();
  await page.getByRole("link", { name: "회원가입", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-up\?/);
  expect(new URL(page.url()).searchParams.get("callbackUrl")).toBe(destination);
  await page.goBack();
  await page
    .getByRole("link", { name: "비밀번호 초기화", exact: true })
    .click();
  expect(new URL(page.url()).searchParams.get("callbackUrl")).toBe(destination);
});
