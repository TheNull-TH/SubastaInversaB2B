const DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))$/i;
const AUCTION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CreateAuctionInput {
  title: string;
  description: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  startsAt: string;
  endsAt: string;
}

export interface PatchAuctionInput {
  title?: string;
  description?: string;
  ceilingPriceMinor?: number;
  minimumDecrementMinor?: number;
  currencyCode?: string;
  startsAt?: string;
  endsAt?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseCreateAuctionInput(
  value: unknown,
): CreateAuctionInput | null {
  if (!isRecord(value) || !hasOnlyAllowedFields(value)) {
    return null;
  }

  const title = parseTitle(value.title);
  const description = parseDescription(value.description);
  const ceilingPriceMinor = parsePositiveMinorUnits(value.ceilingPriceMinor);
  const minimumDecrementMinor = parsePositiveMinorUnits(
    value.minimumDecrementMinor,
  );
  const currencyCode = parseCurrencyCode(value.currencyCode);
  const startsAt = normalizeDateTime(value.startsAt);
  const endsAt = normalizeDateTime(value.endsAt);

  if (
    title === null ||
    description === null ||
    ceilingPriceMinor === null ||
    minimumDecrementMinor === null ||
    currencyCode === null ||
    startsAt === null ||
    endsAt === null ||
    Date.parse(endsAt) <= Date.parse(startsAt)
  ) {
    return null;
  }

  return {
    title,
    description,
    ceilingPriceMinor,
    minimumDecrementMinor,
    currencyCode,
    startsAt,
    endsAt,
  };
}

export function parsePatchAuctionInput(
  value: unknown,
): PatchAuctionInput | null {
  if (!isRecord(value) || !hasOnlyAllowedFields(value)) {
    return null;
  }

  const patch: PatchAuctionInput = {};
  let fieldCount = 0;

  if ("title" in value) {
    const title = parseTitle(value.title);
    if (title === null) {
      return null;
    }
    patch.title = title;
    fieldCount += 1;
  }

  if ("description" in value) {
    const description = parseDescription(value.description);
    if (description === null) {
      return null;
    }
    patch.description = description;
    fieldCount += 1;
  }

  if ("ceilingPriceMinor" in value) {
    const price = parsePositiveMinorUnits(value.ceilingPriceMinor);
    if (price === null) {
      return null;
    }
    patch.ceilingPriceMinor = price;
    fieldCount += 1;
  }

  if ("minimumDecrementMinor" in value) {
    const decrement = parsePositiveMinorUnits(value.minimumDecrementMinor);
    if (decrement === null) {
      return null;
    }
    patch.minimumDecrementMinor = decrement;
    fieldCount += 1;
  }

  if ("currencyCode" in value) {
    const currencyCode = parseCurrencyCode(value.currencyCode);
    if (currencyCode === null) {
      return null;
    }
    patch.currencyCode = currencyCode;
    fieldCount += 1;
  }

  if ("startsAt" in value) {
    const startsAt = normalizeDateTime(value.startsAt);
    if (startsAt === null) {
      return null;
    }
    patch.startsAt = startsAt;
    fieldCount += 1;
  }

  if ("endsAt" in value) {
    const endsAt = normalizeDateTime(value.endsAt);
    if (endsAt === null) {
      return null;
    }
    patch.endsAt = endsAt;
    fieldCount += 1;
  }

  return fieldCount > 0 ? patch : null;
}

export function isAuctionId(value: string): boolean {
  return AUCTION_ID_PATTERN.test(value);
}

function hasOnlyAllowedFields(value: Record<string, unknown>): boolean {
  const allowedFields = new Set([
    "title",
    "description",
    "ceilingPriceMinor",
    "minimumDecrementMinor",
    "currencyCode",
    "startsAt",
    "endsAt",
  ]);
  return Object.keys(value).every((key) => allowedFields.has(key));
}

function parseTitle(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const title = value.trim();
  return title.length > 0 && title.length <= 200 ? title : null;
}

function parseDescription(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const description = value.trim();
  return description.length > 0 && description.length <= 5_000
    ? description
    : null;
}

function parsePositiveMinorUnits(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
    ? value
    : null;
}

function parseCurrencyCode(value: unknown): string | null {
  if (value === undefined) {
    return "PEN";
  }
  if (typeof value !== "string") {
    return null;
  }

  const currencyCode = value.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : null;
}

function normalizeDateTime(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const match = DATE_TIME_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const [
    ,
    rawYear,
    rawMonth,
    rawDay,
    rawHour,
    rawMinute,
    rawSecond = "0",
    rawFraction = "",
    ,
    ,
    rawOffsetHour,
    rawOffsetMinute,
  ] = match;
  const year = Number(rawYear);
  const month = Number(rawMonth);
  const day = Number(rawDay);
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  const second = Number(rawSecond);
  const millisecond = Number(rawFraction.padEnd(3, "0") || "0");

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    (rawOffsetHour !== undefined &&
      (Number(rawOffsetHour) > 23 || Number(rawOffsetMinute) > 59))
  ) {
    return null;
  }

  const wallClock = new Date(0);
  wallClock.setUTCFullYear(year, month - 1, day);
  wallClock.setUTCHours(hour, minute, second, millisecond);
  if (
    wallClock.getUTCFullYear() !== year ||
    wallClock.getUTCMonth() !== month - 1 ||
    wallClock.getUTCDate() !== day
  ) {
    return null;
  }

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return new Date(timestamp).toISOString();
}
