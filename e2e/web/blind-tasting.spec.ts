import { test, expect, login } from "./fixtures";
import type { Page } from "@playwright/test";
import { emptyDraft } from "../../src/features/blind-tasting/model";
import { encodeAnswers } from "../../src/features/blind-tasting/policy";
async function tastingFixture(
  page: Page,
  options: {
    gate?: string;
    published?: boolean;
    review?: Record<string, unknown>;
    conflict?: boolean;
    unowned?: boolean;
    noApplication?: boolean;
    appStatus?: string;
    shipped?: boolean;
    delayWrite?: number;
  } = {},
) {
  const notice = {
    id: 1,
    title: "감각으로 찾는 한 잔",
    status: "PUBLISHED",
    applyOpenAt: "2020-01-01T00:00:00Z",
    applyCloseAt: "2099-01-01T00:00:00Z",
    resultsPublic: !!options.published,
  };
  let saved: Record<string, unknown> | null = options.review ?? null;
  const writes: {
    path: string;
    body: Record<string, unknown>;
    key: string | undefined;
  }[] = [];
  await page.route("**/api/2.0/blind-tastings/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(
      "/api/2.0/blind-tastings",
      "",
    );
    if (req.method() !== "GET") {
      const body = req.postDataJSON();
      writes.push({ path, body, key: req.headers()["idempotency-key"] });
      if (options.delayWrite)
        await new Promise((resolve) => setTimeout(resolve, options.delayWrite));
      if (path.endsWith("/applications")) options.noApplication = false;
      if (path.endsWith("/cancel")) options.appStatus = "CANCELLED";
      if (path.includes("/review")) {
        if (options.conflict) {
          saved = { ...body, version: 4, status: "DRAFT" };
          options.conflict = false;
          return route.fulfill({ status: 409, json: { message: "버전 충돌" } });
        }
        saved = {
          ...body,
          version: Number(body.expectedVersion) + 1,
          status: path.endsWith("/review-submit") ? "SUBMITTED" : "DRAFT",
        };
        return route.fulfill({ json: saved });
      }
      return route.fulfill({ json: { id: 7 } });
    }
    const data: Record<string, unknown> = {
      "/notices": [notice],
      "/notices/1": notice,
      "/me/applications": options.noApplication
        ? []
        : [
            {
              id: 7,
              noticeId: 1,
              status: options.appStatus ?? "PARTICIPATING",
              version: 0,
            },
          ],
      "/me/restrictions": [],
      "/me/applications/7/allocations": options.unowned
        ? []
        : [{ id: 9, blindCode: "WN-021", writingGate: options.gate ?? "OPEN" }],
      "/me/applications/7/shipments": options.shipped
        ? [
            {
              id: 1,
              status: "DISPATCHED",
              dispatchedAt: "2026-11-01T00:00:00Z",
              trackingNumber: "fixture-shipment",
            },
          ]
        : [],
      "/notices/1/revealed-samples": [
        { noticeSampleId: 1, blindCode: "WN-021", name: "공개 위스키" },
      ],
      "/notices/1/results": [
        {
          id: 1,
          blindCode: "WN-021",
          nickname: "테이스터",
          formVersion: "json-v0",
          answersJson: encodeAnswers({
            ...emptyDraft(),
            overall: {
              score: "90.5",
              text: "@시트러스",
              html: "<p>@시트러스</p>",
              flavors: ["citrus"],
            },
          }),
        },
      ],
    };
    if (path === "/allocations/9/review-draft")
      return route.fulfill(
        saved ? { json: saved } : { status: 404, json: { message: "작성 전" } },
      );
    if (!(path in data))
      throw new Error(`Missing blind tasting fixture: ${path}`);
    await route.fulfill({ json: data[path] });
  });
  return writes;
}
test("blind tasting guest login gate", async ({ page }) => {
  await page.goto("/blind-tasting");
  await expect(
    page.getByRole("button", { name: "로그인하고 계속하기" }),
  ).toBeVisible();
});
test("blind tasting owned sample navigates and delivery gate prevents editing", async ({
  page,
}) => {
  await tastingFixture(page, { gate: "WAIT_DELIVERY" });
  await login(page, "/blind-tasting/me/7");
  await page.getByRole("link", { name: "내 리뷰 확인·작성" }).click();
  await expect(
    page.getByText("배송 완료 후 작성 가능", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "리뷰 제출", exact: true }),
  ).toHaveCount(0);
});
test("blind tasting draft saves compatible content and submits updated version", async ({
  page,
}) => {
  const writes = await tastingFixture(page);
  await login(page, "/blind-tasting/me/7/reviews/9");
  await page
    .getByRole("textbox", { name: "총평 점수 (0–100)", exact: true })
    .fill("90.5");
  await page
    .getByRole("textbox", { name: "총평 내용", exact: true })
    .fill("@시트");
  await page
    .getByRole("button", { name: "@시트러스류 추가", exact: true })
    .click();
  await page.getByRole("button", { name: "임시저장", exact: true }).click();
  await expect(
    page.getByText("임시저장했습니다.", { exact: true }),
  ).toBeVisible();
  expect(writes[0].body.expectedVersion).toBe(0);
  expect(
    JSON.parse(String(writes[0].body.answersJson)).notes.overall.flavors,
  ).toContain("citrus");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "리뷰 제출", exact: true }).click();
  await expect(
    page.getByText("제출 완료 · 수정할 수 없습니다.", { exact: true }),
  ).toBeVisible();
  expect(writes[1].body.expectedVersion).toBe(1);
  expect(writes[1].key).toBeTruthy();
});
test("blind tasting results are not fetched before reveal", async ({
  page,
}) => {
  await tastingFixture(page);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await login(page, "/blind-tasting/notices/1/results");
  await expect(
    page.getByText("아직 결과가 공개되지 않았어요.", { exact: true }),
  ).toBeVisible();
  expect(
    requests.some(
      (u) =>
        u.includes("/api/2.0/blind-tastings/notices/1/results") ||
        u.includes("/revealed-samples"),
    ),
  ).toBe(false);
});
test("blind tasting revealed results show flavor tags", async ({ page }) => {
  await tastingFixture(page, { published: true });
  await login(page, "/blind-tasting/notices/1/results");
  await expect(page.getByText("공개 위스키", { exact: true })).toBeVisible();
  await expect(
    page.getByText("시트러스류", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("@시트러스", { exact: true })).toHaveCount(0);
});

const reviewPath = "/blind-tasting/me/7/reviews/9";
test("blind tasting preserves web HTML and images when editing score and flavors", async ({
  page,
}) => {
  await page.route("https://127.0.0.1:8787/review.jpg", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  const draft = emptyDraft();
  draft.overall = {
    text: "향 @시트러스",
    html: '<p><strong>향 @시트러스</strong><img src="https://127.0.0.1:8787/review.jpg" alt="리뷰 사진"></p>',
    score: "80",
    flavors: [],
  };
  const writes = await tastingFixture(page, {
    review: {
      version: 2,
      status: "DRAFT",
      formVersion: "json-v0",
      answersJson: encodeAnswers(draft),
    },
  });
  await login(page, reviewPath);
  await expect(
    page.getByRole("textbox", { name: "총평 내용", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("이미지와 서식이 있는 본문은 원문을 보존합니다.", {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "총평 점수 (0–100)", exact: true })
    .fill("91");
  await page.getByRole("button", { name: "임시저장", exact: true }).click();
  await expect(
    page.getByText("임시저장했습니다.", { exact: true }),
  ).toBeVisible();
  const note = JSON.parse(String(writes[0].body.answersJson)).notes.overall;
  expect(note.html).toBe(draft.overall.html);
  expect(note.text).toBe(draft.overall.text);
  expect(note.score).toBe("91");
});
test("blind tasting conflict retains input and reloads only with confirmation", async ({
  page,
}) => {
  const writes = await tastingFixture(page, { conflict: true });
  await login(page, reviewPath);
  const content = page.getByRole("textbox", { name: "총평 내용", exact: true });
  await content.fill("보존할 내용");
  await page.getByRole("button", { name: "임시저장", exact: true }).click();
  const reload = page.getByRole("button", {
    name: "서버의 최신 리뷰 불러오기",
  });
  await expect(reload).toBeVisible();
  await expect(content).toHaveValue("보존할 내용");
  await expect(
    page.getByRole("button", { name: "임시저장", exact: true }),
  ).toBeDisabled();
  page.once("dialog", (d) => d.dismiss());
  await reload.click();
  await expect(content).toHaveValue("보존할 내용");
  // Cancelling reload must not clear the conflict or enable stale writes.
  page.once("dialog", (d) => d.accept());
  await reload.click();
  await page.getByRole("button", { name: "임시저장", exact: true }).click();
  await expect(
    page.getByText("임시저장했습니다.", { exact: true }),
  ).toBeVisible();
  expect(writes[1].body.expectedVersion).toBe(4);
});
test("blind tasting blocks unowned allocations and submitted reviews", async ({
  page,
}) => {
  await tastingFixture(page, { unowned: true });
  await login(page, reviewPath);
  await expect(page.getByRole("alert")).toContainText(
    "내 샘플을 찾을 수 없습니다",
  );
  await expect(
    page.getByRole("button", { name: "임시저장", exact: true }),
  ).toHaveCount(0);
});
test("blind tasting submitted review is locked", async ({ page }) => {
  await tastingFixture(page, {
    review: {
      version: 3,
      status: "SUBMITTED",
      formVersion: "json-v0",
      answersJson: encodeAnswers(emptyDraft()),
    },
  });
  await login(page, reviewPath);
  await expect(
    page.getByText("제출 완료 · 수정할 수 없습니다.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "총평 내용", exact: true }),
  ).toHaveCount(0);
});
test("blind tasting unsaved review blocks navigation and page unload", async ({
  page,
}) => {
  await tastingFixture(page);
  await login(page, reviewPath);
  const content = page.getByRole("textbox", { name: "총평 내용", exact: true });
  await content.fill("저장 전");
  expect(
    await page.evaluate(() => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }),
  ).toBe(true);
  const dismissed = page.waitForEvent("dialog").then((d) => d.dismiss());
  await page.getByRole("button", { name: "내 샘플 목록", exact: true }).click();
  await dismissed;
  await expect(content).toHaveValue("저장 전");
  const accepted = page.waitForEvent("dialog").then((d) => d.accept());
  await page.getByRole("button", { name: "내 샘플 목록", exact: true }).click();
  await accepted;
  await expect(page).toHaveURL(/blind-tasting\/me\/7$/);
});
test("blind tasting Enter completion preserves suffix and cursor, ignores composing Enter", async ({
  page,
}) => {
  await tastingFixture(page);
  await login(page, reviewPath);
  const content = page.getByRole("textbox", { name: "총평 내용", exact: true });
  await content.fill("향 @시트 뒤 문장");
  await content.evaluate((el: HTMLTextAreaElement) => {
    el.setSelectionRange(5, 5);
    el.dispatchEvent(new Event("select", { bubbles: true }));
  });
  await content.dispatchEvent("keydown", {
    key: "Enter",
    code: "Enter",
    isComposing: true,
    keyCode: 229,
  });
  await expect(content).toHaveValue("향 @시트 뒤 문장");
  await content.press("Enter");
  await expect(content).toHaveValue("향 @시트러스류  뒤 문장");
  await content.press("X");
  await expect(content).toHaveValue("향 @시트러스류 X 뒤 문장");
});

test("blind tasting application sends address and idempotency key", async ({
  page,
}) => {
  const writes = await tastingFixture(page, { noApplication: true });
  await login(page, "/blind-tasting/notices/1");
  for (const [name, value] of [
    ["받는 분", "테이스터"],
    ["연락처", "01012345678"],
    ["우편번호", "12345"],
    ["주소", "서울 테스트로"],
    ["상세 주소", "101호"],
  ]) {
    await page.getByRole("textbox", { name, exact: true }).fill(value);
  }
  await page.getByRole("button", { name: "참여 신청", exact: true }).click();
  await expect(page).toHaveURL(/blind-tasting\/me\/7$/);
  expect(writes).toHaveLength(1);
  expect(writes[0].body.receiverName).toBe("테이스터");
  expect(writes[0].key).toBeTruthy();
});
test("blind tasting cancellation confirms and sends expectedVersion", async ({
  page,
}) => {
  const writes = await tastingFixture(page, { appStatus: "APPLIED" });
  await login(page, "/blind-tasting/me/7");
  await page
    .getByRole("textbox", { name: "취소 사유", exact: true })
    .fill("일정 변경");
  const accepted = page.waitForEvent("dialog").then((d) => d.accept());
  await page.getByRole("button", { name: "참여 취소", exact: true }).click();
  await accepted;
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].body).toEqual({ expectedVersion: 0, reason: "일정 변경" });
});
test("blind tasting shipped sample reports an incident with an idempotency key", async ({
  page,
}) => {
  const writes = await tastingFixture(page, { shipped: true });
  await login(page, "/blind-tasting/me/7");
  await page
    .getByRole("button", { name: "배송 사고 신고", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "사고 내용", exact: true })
    .fill("샘플 파손");
  await page.getByRole("button", { name: "신고 접수", exact: true }).click();
  await expect(
    page.getByText("배송 사고가 접수되었습니다.", { exact: true }),
  ).toBeVisible();
  expect(writes).toHaveLength(1);
  expect(writes[0].body.description).toBe("샘플 파손");
  expect(writes[0].key).toBeTruthy();
});
test("blind tasting rapid save presses make only one request", async ({
  page,
}) => {
  const writes = await tastingFixture(page, { delayWrite: 250 });
  await login(page, reviewPath);
  await page
    .getByRole("textbox", { name: "총평 내용", exact: true })
    .fill("한 번만 저장");
  await page
    .getByRole("button", { name: "임시저장", exact: true })
    .evaluate((el) => {
      (el as HTMLElement).click();
      (el as HTMLElement).click();
    });
  await expect(
    page.getByText("임시저장했습니다.", { exact: true }),
  ).toBeVisible();
  expect(writes).toHaveLength(1);
});
for (const width of [320, 430]) {
  test(`blind tasting flavor sheet and editor fit ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await tastingFixture(page);
    await login(page, reviewPath);
    await page
      .getByRole("button", { name: "총평 플레이버 선택", exact: true })
      .click();
    await expect(page.getByRole("checkbox")).toHaveCount(47);
    await page
      .getByRole("checkbox", { name: "시트러스류", exact: true })
      .click();
    await expect(
      page.getByRole("checkbox", { name: "시트러스류", exact: true }),
    ).toBeChecked();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `artifacts/blind-tasting-sheet-${width}.png`,
    });
    await page.getByRole("button", { name: "선택 완료", exact: true }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "시트러스류 선택 해제", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `artifacts/blind-tasting-editor-${width}.png`,
    });
  });
}
