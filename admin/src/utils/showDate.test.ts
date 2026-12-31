import { describe, it, expect } from "@jest/globals";
import { dateToEndsAt, endsAtToDate } from "./showDate";

describe("showDate", () => {
  it("keeps the Argentine day when the stored UTC time is already the next day", () => {
    expect(endsAtToDate("2026-12-12T02:59:59.000Z")).toBe("2026-12-11");
  });

  it("round-trips a picked date", () => {
    expect(endsAtToDate(dateToEndsAt("2027-01-22"))).toBe("2027-01-22");
  });

  it.each([undefined, null, ""])("is empty when there is no date (%p)", (value) => {
    expect(endsAtToDate(value)).toBe("");
  });
});
