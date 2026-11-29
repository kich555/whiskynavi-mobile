import { test, expect } from "./fixtures";
import library from "../../src/data/editorial/library.json";

for (const board of ["news", "community"] as const) {
  test(`${board}: notice preview failure recovers without blocking posts`, async ({
    page,
  }) => {
    let failed = true;
    await page.route(`**/api/boards/${board}/announcements?*`, (route) =>
      route.fulfill(
        failed
          ? { status: 503, json: { message: "공지 조회 실패" } }
          : {
              json: {
                content: [
                  {
                    id: 80,
                    scope: "BOARD",
                    pinned: true,
                    title: "복구된 공지",
                  },
                ],
                page: { totalPages: 1, totalElements: 1 },
              },
            },
      ),
    );
    await page.goto(`/board/${board}`);
    await expect(
      page.getByText("공지를 불러오지 못했어요.", { exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("board-row-1")).toBeVisible();
    failed = false;
    await page
      .getByRole("button", { name: "공지 다시 불러오기", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: "공지 · 복구된 공지", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("공지를 불러오지 못했어요.", { exact: true }),
    ).toHaveCount(0);
    await expect(page.getByTestId("board-row-1")).toBeVisible();
  });

  test(`${board}: pinned preview is one row and complete notices paginate`, async ({
    page,
  }) => {
    const items = Array.from({ length: 25 }, (_, i) => ({
      id: 100 + i,
      scope: "BOARD",
      pinned: i < 5,
      title: `게시판 공지 ${i + 1}`,
      createdAt: "2026-11-01T00:00:00Z",
    }));
    const listRequests: URL[] = [];
    await page.route(`**/api/boards/${board}/announcements?*`, (route) => {
      const url = new URL(route.request().url());
      const size = Number(url.searchParams.get("size"));
      const index = Number(url.searchParams.get("page"));
      if (size === 20) listRequests.push(url);
      return route.fulfill({
        json: {
          content: items.slice(index * size, (index + 1) * size),
          page: {
            totalPages: Math.ceil(items.length / size),
            totalElements: items.length,
          },
        },
      });
    });
    await page.goto(`/board/${board}`);
    await expect(
      page.getByRole("link", { name: /^공지 · 게시판 공지/ }),
    ).toHaveCount(1);
    await page
      .getByRole("button", { name: "공지 더 보기", exact: true })
      .click();
    await expect(page.getByTestId("board-row-100")).toBeVisible();
    await page
      .getByRole("button", { name: "더 보기", exact: true })
      .scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "더 보기", exact: true }).click();
    await page.getByTestId("infinite-list").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect(page.getByTestId("board-row-124")).toBeAttached();
    await page.getByTestId("infinite-list").evaluate((el) => {
      el.scrollTop = 0;
    });
    await expect(page.getByTestId("board-row-100")).toBeVisible();
    expect(listRequests.map((url) => url.searchParams.get("page"))).toEqual(
      expect.arrayContaining(["0", "1"]),
    );
    expect(
      listRequests.every(
        (url) =>
          !url.searchParams.has("postTypeCode") &&
          !url.searchParams.has("keyword"),
      ),
    ).toBe(true);
  });

  test(`${board}: selected category and submitted search reach the posts API`, async ({
    page,
  }) => {
    await page.route(`**/api/boards/${board}`, (route) =>
      route.fulfill({
        json: {
          id: 1,
          postTypes: [
            { code: "GENERAL", name: "자유", usages: ["POST"] },
            {
              code: "BOTH",
              name: "공통 분류",
              usages: ["POST", "ANNOUNCEMENT"],
            },
            { code: "NOTICE", name: "공지 전용", usages: ["ANNOUNCEMENT"] },
          ],
        },
      }),
    );
    const requests: URL[] = [];
    await page.route(`**/api/boards/${board}/posts?*`, (route) => {
      requests.push(new URL(route.request().url()));
      return route.fulfill({
        json: { content: [], page: { totalPages: 0, totalElements: 0 } },
      });
    });
    await page.goto(`/board/${board}`);
    await expect(
      page.getByRole("button", { name: "공지 전용", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "공통 분류", exact: true }).click();
    await page
      .getByRole("button", {
        name: `${board === "news" ? "소식 검색" : "게시글 검색"} 열기`,
        exact: true,
      })
      .click();
    const input = page.getByRole("textbox", {
      name: board === "news" ? "소식 검색" : "게시글 검색",
      exact: true,
    });
    await input.fill("  위스키  ");
    await input.press("Enter");
    await expect
      .poll(() =>
        requests.some(
          (url) =>
            url.searchParams.get("postTypeCode") === "BOTH" &&
            url.searchParams.get("keyword") === "위스키",
        ),
      )
      .toBe(true);
    await page
      .getByRole("button", {
        name: board === "news" ? "모든 소식" : "모든 글",
        exact: true,
      })
      .click();
    await expect
      .poll(() => requests.at(-1)?.searchParams.get("postTypeCode"))
      .toBeNull();
    expect(requests.at(-1)?.searchParams.get("keyword")).toBe("위스키");
  });
}

const coveredStory = library.find((story) => story.cover)!;

for (const width of [320, 390, 430]) {
  test(`board feed prioritizes posts and keeps search usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    const requests: URL[] = [];
    await page.route("**/api/boards/news/posts?*", (route) => {
      const url = new URL(route.request().url());
      requests.push(url);
      return route.fulfill({
        json: {
          content: Array.from(
            { length: url.searchParams.get("keyword") ? 1 : 8 },
            (_, i) => ({
              id: i + 1,
              title:
                i === 0
                  ? "톰슨브로스 롱몬 1985 제품 입고 누락에 따른 사과 및 후속 조치 안내"
                  : `위스키 소식 ${i + 1}`,
              content:
                i === 1
                  ? "<p><br></p>"
                  : "<p>위스키와 관련된 새로운 소식을 전합니다.</p><p>자세한 내용은 게시글에서 확인해 주세요.</p>",
              authorNickname: "위스키내비",
              authorAdmin: true,
              createdAt: "2026-11-28T10:00:00+09:00",
              postType: { name: "제품 정보 업데이트" },
              commentCount: 3,
              viewCount: 100,
            }),
          ),
          page: { totalPages: 1, totalElements: 8 },
        },
      });
    });
    await page.goto("/board/news");
    const first = page.getByTestId("board-row-1");
    await expect(first).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "소식 검색", exact: true }),
    ).toHaveCount(0);
    const firstBox = (await first.boundingBox())!;
    expect(firstBox.y).toBeLessThan(300);
    expect(firstBox.x).toBeGreaterThanOrEqual(0);
    expect(firstBox.x + firstBox.width).toBeLessThanOrEqual(width);
    const preview = page.getByTestId("board-preview-1");
    await expect(preview).toContainText("위스키와 관련된 새로운 소식");
    expect((await preview.boundingBox())!.height).toBeLessThanOrEqual(43);
    await expect(page.getByTestId("board-preview-2")).toHaveCount(0);
    await page
      .getByRole("button", { name: "소식 검색 열기", exact: true })
      .click();
    const input = page.getByRole("textbox", { name: "소식 검색", exact: true });
    await input.fill("  롱몬  ");
    await input.press("Enter");
    await expect
      .poll(() => requests.at(-1)?.searchParams.get("keyword"))
      .toBe("롱몬");
    await page
      .getByRole("button", { name: "소식 검색 닫기", exact: true })
      .click();
    await expect(input).toHaveCount(0);
    await expect(page.getByTestId("board-row-3")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "소식 검색 열기", exact: true }),
    ).toBeFocused();
    const general = page.getByRole("button", { name: "자유", exact: true });
    expect((await general.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await general.click();
    await expect(general).toHaveAttribute("aria-selected", "true");
    await page.getByRole("link", { name: "글쓰기", exact: true }).click();
    await expect(page).toHaveURL(/\/board\/news\/posts\/new$/);
  });
}

for (const width of [320, 390, 430]) {
  test(`column image and text align at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/stories");
    const card = page.getByTestId(`story-card-${coveredStory.slug}`);
    await card.scrollIntoViewIfNeeded();
    const cover = card.getByTestId("story-cover");
    const body = card.getByTestId("story-body");
    await expect(cover).toBeVisible();
    const imageBox = (await cover.boundingBox())!;
    const textBox = (await body.boundingBox())!;
    expect(Math.abs(imageBox.x - textBox.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(imageBox.width - textBox.width)).toBeLessThanOrEqual(1);
    const cardBox = (await card.boundingBox())!;
    expect(cardBox.x).toBeGreaterThanOrEqual(0);
    expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(width);
  });
}

test("column cover failure leaves its title and detail link usable", async ({
  page,
}) => {
  await page.route("**/assets/assets/editorial/**", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  // Match exported hashed assets as well as Metro's asset paths.
  await page.route(/\/assets\/.*editorial.*\.(webp|png|jpg)(\?|$)/, (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.goto("/stories");
  const card = page.getByTestId(`story-card-${coveredStory.slug}`);
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByTestId("story-cover")).toHaveCount(0);
  await expect(
    card.getByText(coveredStory.title, { exact: true }),
  ).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(new RegExp(`/stories/${coveredStory.slug}$`));
  await expect(
    page.getByRole("heading", { name: coveredStory.title, exact: true }),
  ).toBeVisible();
});

for (const board of ["news", "community"] as const) {
  test(`${board}: empty notices and failed posts recover independently`, async ({
    page,
  }) => {
    let postsFailed = true;
    await page.route(`**/api/boards/${board}/announcements?*`, (route) =>
      route.fulfill({
        json: { content: [], page: { totalPages: 0, totalElements: 0 } },
      }),
    );
    await page.route(`**/api/boards/${board}/posts?*`, (route) =>
      route.fulfill(
        postsFailed
          ? {
              status: 503,
              json: { message: "게시글 조회 실패" },
            }
          : {
              json: {
                content: [
                  {
                    id: 901,
                    title: "다시 불러온 글",
                    postType: { name: "자유" },
                  },
                ],
                page: { totalPages: 1, totalElements: 1 },
              },
            },
      ),
    );
    await page.goto(`/board/${board}`);
    await expect(
      page.getByText("상단에 고정된 공지가 없습니다.", { exact: true }),
    ).toBeVisible();
    const retry = page.getByRole("button", {
      name: "다시 불러오기",
      exact: true,
    });
    await expect(retry).toBeVisible();
    postsFailed = false;
    await retry.click();
    await expect(page.getByTestId("board-row-901")).toBeVisible();
    await page
      .getByRole("button", { name: "공지 더 보기", exact: true })
      .click();
    await expect(
      page.getByText("표시할 항목이 없습니다.", { exact: true }),
    ).toBeVisible();
    await expect(retry).toHaveCount(0);
    await page
      .getByRole("button", {
        name: `${board === "news" ? "모든 소식" : "모든 글"}로 돌아가기`,
        exact: true,
      })
      .click();
    await expect(page.getByTestId("board-row-901")).toBeVisible();
  });
}
