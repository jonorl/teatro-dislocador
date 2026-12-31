// Argentina has no daylight saving, so a fixed offset is enough and keeps the result independent of the browser's timezone.
const OFFSET = "-03:00";
const OFFSET_MS = 3 * 60 * 60 * 1000;

// End of the day, matching what the Instagram workflow stores, so a show counts as upcoming until its day is over.
export const dateToEndsAt = (date: string) => `${date}T23:59:59${OFFSET}`;

export const endsAtToDate = (endsAt?: string | null) =>
  endsAt ? new Date(new Date(endsAt).getTime() - OFFSET_MS).toISOString().slice(0, 10) : "";
