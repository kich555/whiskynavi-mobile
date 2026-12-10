import { describe, expect, it } from "vitest";
import {
  canWrite,
  canEditNoteText,
  decodeAnswers,
  encodeAnswers,
  noticeStatus,
  recruiting,
  restricted,
  validateAddress,
  validateDraft,
} from "../src/features/blind-tasting/policy";
import {
  emptyDraft,
  validScore,
  FLAVORS,
} from "../src/features/blind-tasting/model";
import {
  mentionAtCursor,
  replaceFlavorMentions,
  searchFlavors,
} from "../src/features/blind-tasting/flavor-mentions";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const notice = {
  status: "PUBLISHED",
  applyOpenAt: "2026-11-01T00:00:00Z",
  applyCloseAt: "2026-11-02T00:00:00Z",
};
describe("blind tasting member contract", () => {
  it("opens at start, closes at end, never recruits cancelled notices", () => {
    expect(recruiting(notice, Date.parse(notice.applyOpenAt))).toBe(true);
    expect(recruiting(notice, Date.parse(notice.applyCloseAt))).toBe(false);
    expect(
      recruiting(
        { ...notice, status: "CANCELLED" },
        Date.parse(notice.applyOpenAt),
      ),
    ).toBe(false);
    expect(noticeStatus({ status: "FULFILLMENT" })).toBe("진행 중");
    expect(noticeStatus({ ...notice, resultsPublic: true })).toBe("종료");
  });
  it.each(["0", "0.0", "99.9", "100", "100.0"])("accepts score %s", (score) =>
    expect(validScore(score)).toBe(true),
  );
  it.each(["", "100.1", "1.23", "-1", "1e2", "NaN"])(
    "rejects score %s",
    (score) => expect(validScore(score)).toBe(false),
  );
  it("requires total score and nonblank summary only for submit", () => {
    const d = emptyDraft();
    expect(validateDraft(d)).toBeNull();
    expect(validateDraft(d, true)).not.toBeNull();
    d.overall.score = "80.5";
    d.overall.text = "시트러스";
    expect(validateDraft(d, true)).toBeNull();
    d.nose.score = "4.22";
    expect(validateDraft(d, true)).not.toBeNull();
  });
  it("round trips web HTML, score and flavor fields without rewriting", () => {
    const d = emptyDraft();
    d.overall = {
      text: "향",
      html: "<p><strong>향</strong></p>",
      score: "90.1",
      flavors: ["citrus"],
    };
    expect(decodeAnswers(encodeAnswers(d), "json-v0")).toEqual(d);
  });
  it("rejects unknown formats, malformed notes and unknown flavor IDs", () => {
    expect(decodeAnswers("{}", "json-v1")).toBeNull();
    expect(decodeAnswers("not json", "json-v0")).toBeNull();
    expect(
      decodeAnswers('{"schema":"whiskynavi-review-v1","notes":{}}', "json-v0"),
    ).toBeNull();
    const d = emptyDraft();
    d.overall.flavors = ["unknown"];
    expect(decodeAnswers(encodeAnswers(d), "json-v0")).toBeNull();
  });
  it("blocks delivery gates, submitted reviews, missing versions and cancellation", () => {
    const app = { status: "PARTICIPATING" },
      a = { writingGate: "OPEN" };
    expect(canWrite(app, a, notice, null)).toBe(true);
    expect(canWrite(app, { writingGate: "WAIT_DELIVERY" }, notice, null)).toBe(
      false,
    );
    expect(canWrite({ status: "CANCELLED" }, a, notice, null)).toBe(false);
    expect(canWrite(app, a, notice, { status: "SUBMITTED", version: 1 })).toBe(
      false,
    );
    expect(
      canWrite(app, a, notice, {
        status: "DRAFT",
        answersJson: encodeAnswers(emptyDraft()),
        formVersion: "json-v0",
      }),
    ).toBe(false);
  });
  it("expires active restrictions at exact end and validates address lengths", () => {
    expect(
      restricted(
        { status: "ACTIVE", endsAt: notice.applyCloseAt },
        Date.parse(notice.applyCloseAt),
      ),
    ).toBe(false);
    expect(validateAddress({})).not.toBeNull();
    expect(
      validateAddress({
        receiverName: "이름",
        receiverPhone: "01012345678",
        postalCode: "12345",
        address: "서울",
        addressDetail: "",
      }),
    ).toBeNull();
  });
  it("finds Korean aliases and preserves emails and unknown mentions", () => {
    expect(searchFlavors("왁시")[0]?.id).toBe("waxy");
    expect(mentionAtCursor("좋은 @시트", 6)?.query).toBe("시트");
    expect(
      replaceFlavorMentions(
        "mail@citrus.com @시트러스 @unknown",
        (f) => `[${f.id}]`,
      ),
    ).toBe("mail@citrus.com [citrus] @unknown");
  });
  it("bundles every approved flavor icon locally", () => {
    expect(FLAVORS).toHaveLength(47);
    for (const f of FLAVORS)
      expect(
        existsSync(resolve(`assets/blind-tasting/flavors/${f.id}.webp`)),
      ).toBe(true);
  });
});

it("never converts rich HTML or mismatched text to plain text", () => {
  const note = { ...emptyDraft().overall, text: "향", html: "<p>향</p>" };
  expect(canEditNoteText(note)).toBe(true);
  for (const html of [
    "<p><strong>향</strong></p>",
    '<p>향<img src="https://example.com/a.jpg"></p>',
    '<p style="color:red">향</p>',
    "<p>다른 원문</p>",
  ]) {
    expect(canEditNoteText({ ...note, html })).toBe(false);
  }
});
it("search sheet can show all matches while autocomplete is bounded", () => {
  expect(searchFlavors("")).toHaveLength(6);
  expect(searchFlavors("", FLAVORS.length)).toHaveLength(47);
});
it("fails closed for missing application status", () => {
  expect(canWrite({}, { writingGate: "OPEN" }, notice, null)).toBe(false);
});
