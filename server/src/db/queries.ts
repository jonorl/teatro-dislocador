import { Prisma } from "@prisma/client";
import { prisma } from "./client";

// --- Classes Queries ---
export const classQueries = {
  getAll: () => 
    prisma.class.findMany({ orderBy: { createdAt: "desc" } }),

  create: (data: { title: string; description?: string; schedule: string; image?: string; instagramId?: string }) =>
    prisma.class.create({ data }),

  update: (id: string, data: { title?: string; description?: string; schedule?: string; image?: string; instagramId?: string }) =>
    prisma.class.update({ where: { id }, data }),

  delete: (id: string) => 
    prisma.class.delete({ where: { id } }),
};

// --- Gallery Queries ---
export const galleryQueries = {
  getAll: () => 
    prisma.gallery.findMany({ orderBy: { createdAt: "desc" } }),

  create: (url: string) => 
    prisma.gallery.create({ data: { url } }),

  getById: (id: string) =>
    prisma.gallery.findUnique({ where: { id } }),

  delete: (id: string) => 
    prisma.gallery.delete({ where: { id } }),
};

// --- Showcase Queries ---
export interface ShowcaseData {
  title: string;
  dates: string;
  image: string;
  author?: string;
  director?: string;
  duration?: string;
  description?: string;
  instagramId?: string;
  endsAt?: Date;
}

// What visitors can still attend comes first, soonest at the top; past shows follow, most recent first.
// Undated shows lead so they aren't buried, since nothing says whether they are over.
const byRelevance = (now: Date) => (a: { endsAt: Date | null }, b: { endsAt: Date | null }) => {
  const rank = (endsAt: Date | null) => (!endsAt ? 0 : endsAt >= now ? 1 : 2);
  const difference = rank(a.endsAt) - rank(b.endsAt);
  if (difference || !a.endsAt || !b.endsAt) return difference;
  const soonestFirst = a.endsAt.getTime() - b.endsAt.getTime();
  return a.endsAt >= now ? soonestFirst : -soonestFirst;
};

export const showcaseQueries = {
  // Sorting is stable, so the query's order settles ties.
  getAll: async (now = new Date()) =>
    (await prisma.showcase.findMany({ orderBy: { createdAt: "desc" } })).sort(byRelevance(now)),

  create: (data: ShowcaseData) => 
    prisma.showcase.create({ data }),

  update: (id: string, data: Partial<ShowcaseData>) => 
    prisma.showcase.update({ where: { id }, data }),

  delete: (id: string) => 
    prisma.showcase.delete({ where: { id } }),

  // Shows stay listed for a month after they happen. Shows without an end date
  // (undated posts, older CMS entries) only have free text the server can't parse, so the month counts from their last edit.
  deleteExpired: async (now: Date) => {
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const where = {
      OR: [
        { endsAt: { lt: monthAgo } },
        { endsAt: null, updatedAt: { lt: monthAgo } },
      ],
    };
    const expired = await prisma.showcase.findMany({ where, select: { id: true, title: true } });
    await prisma.showcase.deleteMany({ where: { id: { in: expired.map((s) => s.id) } } });
    return expired;
  },
};

// --- Instagram Queries ---
export const instagramQueries = {
  getRecentIds: (limit: number) =>
    prisma.instagramPost.findMany({ select: { id: true }, orderBy: { createdAt: "desc" }, take: limit }),

  record: (id: string, decision: Prisma.InputJsonValue) =>
    prisma.instagramPost.upsert({ where: { id }, create: { id, decision }, update: { decision } }),
};

// --- Maintenance Queries ---
export const maintenanceQueries = {
  // Every image URL the site still points at, across all tables that store one.
  getReferencedImageUrls: async () => {
    const [shows, classes, gallery] = await Promise.all([
      prisma.showcase.findMany({ select: { image: true } }),
      prisma.class.findMany({ select: { image: true } }),
      prisma.gallery.findMany({ select: { url: true } }),
    ]);
    return [...shows.map((s) => s.image), ...classes.map((c) => c.image), ...gallery.map((g) => g.url)]
      .filter((url): url is string => Boolean(url));
  },
};

// --- Health Queries ---
export const healthQueries = {
  ping: () => prisma.$queryRaw`SELECT 1`,
};
