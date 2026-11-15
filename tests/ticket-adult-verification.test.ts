import { describe, expect, it } from "vitest";
import { isAdultTicketBirthDate } from "../src/lib/ticket-adult-verification";
describe("ticket adult entry policy", () => {
  it("uses the Korean year boundary", () => {
    expect(
      isAdultTicketBirthDate("2008-12-31", new Date("2026-12-31T14:59:59Z")),
    ).toBe(false);
    expect(
      isAdultTicketBirthDate("2008-12-31", new Date("2026-12-31T15:00:00Z")),
    ).toBe(true);
  });
  it.each([
    "",
    "2000-02-30",
    "1990-13-01",
    "1990-1-01",
    "not-a-date",
    "2100-01-01",
  ])("rejects invalid or underage birthday %s", (birthday) => {
    expect(isAdultTicketBirthDate(birthday, new Date("2026-11-15"))).toBe(
      false,
    );
  });
});
