import { jest, describe, it, expect } from "@jest/globals";
import { prisma } from "../src/db/client";
import { showcaseQueries, maintenanceQueries } from "../src/db/queries";

// The real client needs Postgres, so it is replaced outright.
jest.mock("../src/db/client", () => ({
  prisma: {
    showcase: { findMany: jest.fn(), deleteMany: jest.fn() },
    class: { findMany: jest.fn() },
    gallery: { findMany: jest.fn() },
  },
}));

const db = prisma as any;

describe("showcaseQueries.getAll", () => {
  it("lists undated shows, then upcoming ones soonest first, then past ones most recent first", async () => {
    const show = (id: string, endsAt: string | null) => ({ id, endsAt: endsAt && new Date(endsAt) });
    db.showcase.findMany.mockResolvedValue([
      show("past-old", "2026-12-06T02:59:59Z"),
      show("march", "2027-03-06T02:59:59Z"),
      show("undated", null),
      show("past-recent", "2026-12-21T02:59:59Z"),
      show("january", "2027-01-23T02:59:59Z"),
    ]);

    const shows = await showcaseQueries.getAll(new Date("2026-12-31T12:00:00Z"));

    expect(shows.map((s) => s.id)).toEqual(["undated", "january", "march", "past-recent", "past-old"]);
  });
});

describe("showcaseQueries.deleteExpired", () => {
  it("removes dated shows a month after they end and undated shows a month after their last edit", async () => {
    db.showcase.findMany.mockResolvedValue([{ id: "a", title: "Hamlet" }, { id: "b", title: "Yerma" }]);
    const now = new Date("2026-10-31T12:00:00Z");
    const monthAgo = new Date("2026-10-01T12:00:00Z");

    const removed = await showcaseQueries.deleteExpired(now);

    expect(db.showcase.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { endsAt: { lt: monthAgo } },
          { endsAt: null, updatedAt: { lt: monthAgo } },
        ],
      },
      select: { id: true, title: true },
    });
    expect(db.showcase.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["a", "b"] } } });
    expect(removed).toEqual([{ id: "a", title: "Hamlet" }, { id: "b", title: "Yerma" }]);
  });
});

describe("maintenanceQueries.getReferencedImageUrls", () => {
  it("collects image urls from every table and drops empty ones", async () => {
    db.showcase.findMany.mockResolvedValue([{ image: "s1.jpg" }, { image: null }]);
    db.class.findMany.mockResolvedValue([{ image: "" }, { image: "c1.jpg" }]);
    db.gallery.findMany.mockResolvedValue([{ url: "g1.jpg" }]);

    await expect(maintenanceQueries.getReferencedImageUrls()).resolves.toEqual(["s1.jpg", "c1.jpg", "g1.jpg"]);
  });
});
